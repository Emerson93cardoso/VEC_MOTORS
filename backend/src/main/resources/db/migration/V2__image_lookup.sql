CREATE INDEX listing_gallery ON images(listing, id);
CREATE INDEX listing_history ON history(listing, created);
CREATE INDEX seller_dashboard ON listings(owner, created DESC);
