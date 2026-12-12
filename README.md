# karshis-designs-site

Private working copy of https://karshisdesigns.webflow.io/, prepared for free static hosting.
The mirror/ folder is filled by the "Copy live site" workflow.
Nothing here is live yet.

## Layout
- `mirror/` is the raw download of the live Webflow site (refreshed by the "Copy live site" job).
- `site/` is the cleaned copy that runs without Webflow: pages at the top, everything they load under `site/_ext/`. Forms send email through FormSubmit. This is what will be hosted.
- `tools/` rebuilds `site/` from `mirror/` (`build_site.py`, then the finish script) and checks links (`check_links.py`).
- `checks/` holds pictures of every page from the "Check the rebuilt site" job.

After building, run `python3 tools/fix_sri.py site` last. It recomputes the
integrity hashes on scripts and styles, because the copies were edited and
browsers refuse files whose hash doesn't match.
