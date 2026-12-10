# Production notes for CaratSense

Started in milestone 1; filled out in milestone 8.

- **Ownership and retention.** Netritva owns the code. Data is kept for one year, then deleted. Retention automation is not in the prototype.
- **Login.** Replace the demo role picker with Auth.js email magic link (needs a database adapter and an SMTP or email API key) or the party's SSO. Remove the `demo` Credentials provider.
- **Middleware.** Runs on the Node runtime in the prototype. For edge hosting, split the Auth.js config so middleware does not import the database.
- **Secrets.** Use a secret manager. `AUTH_SECRET` must be a strong random value.
- **Photos.** Field photos and proof-of-play photos sit in a local folder (`.uploads/`). Production needs object storage with signed links, virus scanning, EXIF stripping (phones embed location) and the same one-year deletion.
- **Offline field form.** The service worker is deliberately small. Production should version its cache per release and cap how many queued reports a phone keeps.
