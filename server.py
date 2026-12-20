import base64
import hashlib
import io
import json
import os
import secrets
import sqlite3
import time
from contextlib import closing
from typing import Literal

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps
from pydantic import BaseModel, Field

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
DB = os.getenv("VEC_DB", "vec.sqlite3")
ADMIN = os.getenv("VEC_ADMIN", "")
Image.MAX_IMAGE_PIXELS = 24000000

with closing(sqlite3.connect(DB)) as db:
    db.executescript("""
    CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY, salt BLOB, digest BLOB);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, name TEXT, expires INTEGER);
    CREATE TABLE IF NOT EXISTS ads(id INTEGER PRIMARY KEY, owner TEXT, data TEXT, image BLOB,
        state TEXT DEFAULT 'ativo', verified INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS offers(id INTEGER PRIMARY KEY, ad INTEGER, buyer TEXT,
        amount INTEGER, trade TEXT, turn TEXT, status TEXT DEFAULT 'aberta');
    """)


def connect():
    db = sqlite3.connect(DB)
    db.row_factory = sqlite3.Row
    return db


@app.middleware("http")
async def protect(request: Request, call_next):
    if request.method == "POST":
        if request.headers.get("x-vec") != "1":
            return Response(status_code=403)
        if not request.headers.get("content-length", "").isdigit() or int(request.headers["content-length"]) > 6000000:
            return Response(status_code=413)
    result = await call_next(request)
    result.headers["Cache-Control"] = "no-store"
    result.headers["X-Content-Type-Options"] = "nosniff"
    return result


def user(db, request):
    row = db.execute("SELECT name FROM sessions WHERE token=? AND expires>?",
                     (request.cookies.get("vec"), time.time())).fetchone()
    return row[0] if row else None


class Login(BaseModel):
    name: str = Field(pattern=r"^[a-zA-Z0-9_]{3,32}$")
    password: str = Field(min_length=8, max_length=128)
    signup: bool = Field(alias="register")


@app.post("/auth")
def auth(login: Login, response: Response, request: Request):
    name = login.name.lower()
    with closing(connect()) as db, db:
        row = db.execute("SELECT * FROM users WHERE name=?", (name,)).fetchone()
        salt = row["salt"] if row else secrets.token_bytes(16)
        digest = hashlib.scrypt(login.password.encode(), salt=salt, n=16384, r=8, p=1)
        if login.signup:
            if name == ADMIN:
                raise HTTPException(403, "Nome reservado.")
            try:
                db.execute("INSERT INTO users VALUES(?,?,?)", (name, salt, digest))
            except sqlite3.IntegrityError:
                raise HTTPException(409, "Usuário já cadastrado.")
        elif not row or not secrets.compare_digest(row["digest"], digest):
            raise HTTPException(401, "Usuário ou senha incorretos.")
        token = secrets.token_urlsafe(32)
        db.execute("DELETE FROM sessions WHERE expires<? OR token=?", (time.time(), request.cookies.get("vec")))
        db.execute("INSERT INTO sessions VALUES(?,?,?)", (token, name, time.time()+604800))
        response.set_cookie("vec", token, httponly=True, samesite="lax", max_age=604800,
                            secure=request.url.hostname not in ("localhost", "127.0.0.1"))
    return True


@app.post("/logout")
def logout(request: Request, response: Response):
    with closing(connect()) as db, db:
        db.execute("DELETE FROM sessions WHERE token=?", (request.cookies.get("vec"),))
    response.delete_cookie("vec")
    return True


@app.get("/data")
def data(request: Request):
    with closing(connect()) as db:
        name = user(db, request)
        admin = bool(name and name == ADMIN)
        ads = [dict(json.loads(r["data"]), id=r["id"], owner=r["owner"], state=r["state"],
                    verified=r["verified"]) for r in db.execute(
            "SELECT id,owner,data,state,verified FROM ads WHERE state='ativo' OR owner=? OR ?", (name, admin))]
        offers = db.execute("""SELECT offers.*, ads.owner FROM offers JOIN ads ON ad=ads.id
            WHERE buyer=? OR owner=? ORDER BY offers.id DESC""", (name, name)).fetchall()
        return dict(name=name, admin=admin, ads=ads, offers=[dict(o) for o in offers])


@app.get("/photo/{ad}")
def photo(ad: int):
    with closing(connect()) as db:
        row = db.execute("SELECT image FROM ads WHERE id=? AND state='ativo'", (ad,)).fetchone()
        if not row:
            raise HTTPException(404)
        return Response(row[0], media_type="image/webp")


class Ad(BaseModel):
    brand: str = Field(min_length=1, max_length=40)
    model: str = Field(min_length=1, max_length=60)
    version: str = Field(min_length=1, max_length=80)
    year: int = Field(ge=1900, le=2030)
    km: int = Field(ge=0, le=9999999)
    price: int = Field(gt=0, le=99999999)
    gear: Literal["Automático", "Manual"]
    type: Literal["SUV", "Hatch", "Sedã", "Picape", "Outro"]
    consumption: float = Field(ge=1, le=100)
    phone: str = Field(pattern=r"^[0-9]{10,11}$")
    exchange: bool
    photo: str


@app.post("/ads")
def publish(ad: Ad, request: Request):
    with closing(connect()) as db, db:
        name = user(db, request)
        if not name:
            raise HTTPException(401, "Entre para anunciar.")
        try:
            image = Image.open(io.BytesIO(base64.b64decode(ad.photo, validate=True)), formats=["JPEG","PNG","WEBP"])
            if image.width * image.height > Image.MAX_IMAGE_PIXELS:
                raise ValueError()
            image = ImageOps.exif_transpose(image).convert("RGB")
            image.thumbnail((1280, 960))
            output = io.BytesIO()
            image.save(output, "WEBP", quality=86)
        except (ValueError, OSError, Image.DecompressionBombError):
            raise HTTPException(400, "Use uma imagem válida de até 24 megapixels.")
        db.execute("INSERT INTO ads(owner,data,image) VALUES(?,?,?)",
                   (name, ad.model_dump_json(exclude={"photo"}), output.getvalue()))
    return True


class Action(BaseModel):
    action: Literal["ativo","pausado","vendido","bloqueado","verificar","oferta","aceita","recusada","contraproposta"]
    id: int
    amount: int = Field(default=1, gt=0, le=99999999)
    trade: str = Field(default="", max_length=120)


@app.post("/action")
def act(a: Action, request: Request):
    with closing(connect()) as db, db:
        db.execute("BEGIN IMMEDIATE")
        name = user(db, request)
        denied = HTTPException(403, "Ação indisponível. Atualize a página.")
        if not name:
            raise denied
        if a.action in ("aceita","recusada","contraproposta"):
            offer = db.execute("""SELECT offers.*,owner FROM offers JOIN ads ON ads.id=ad
                WHERE offers.id=? AND turn=? AND status='aberta' AND state='ativo'""", (a.id,name)).fetchone()
            if not offer:
                raise denied
            if a.action == "contraproposta":
                other = offer["buyer"] if name == offer["owner"] else offer["owner"]
                db.execute("UPDATE offers SET amount=?,turn=? WHERE id=?", (a.amount,other,a.id))
            else:
                db.execute("UPDATE offers SET status=? WHERE id=?", (a.action,a.id))
            return True
        ad = db.execute("SELECT * FROM ads WHERE id=?", (a.id,)).fetchone()
        if not ad:
            raise denied
        if a.action == "oferta":
            if ad["state"] != "ativo" or name == ad["owner"] or (a.trade and not json.loads(ad["data"])["exchange"]):
                raise denied
            db.execute("INSERT INTO offers(ad,buyer,amount,trade,turn) VALUES(?,?,?,?,?)",
                       (a.id,name,a.amount,a.trade,ad["owner"]))
        elif a.action == "verificar" and name == ADMIN and name != ad["owner"]:
            db.execute("UPDATE ads SET verified=1-verified WHERE id=?", (a.id,))
        elif a.action in ("ativo","pausado","vendido","bloqueado") and (
                name == ADMIN or (name == ad["owner"] and "bloqueado" not in (ad["state"],a.action))):
            db.execute("UPDATE ads SET state=? WHERE id=?", (a.action,a.id))
        else:
            raise denied
    return True


app.mount("/", StaticFiles(directory="public", html=True))
