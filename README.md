# UVIT Data Discovery Portal

Static search, sky-map, and target-resolution interface for discovering public AstroSat UVIT Level 2 (Data Release v7) observations hosted by the Indian Space Science Data Centre (ISSDC).

## Features

- **Target Name Resolution & Cone Search**: Resolve astronomical source names via CDS Sesame (SIMBAD/NED) or filter by J2000 coordinates and search radius.
- **Interactive All-Sky Map**: Toggle between Galactic `(l, b)` and Equatorial `(J2000)` Aitoff projections with exposure-scaled point markers.
- **Catalog Filtering & Batch Queue**: Filter by channel, optical element, and observation year, inspect mode-wise telemetry, export CSV tables, or generate `curl`/`wget` download scripts with MD5 verification.
- **Level 2 Science Data Guide**: Concise reference for DR v7 tarball structure, FITS suffixes, filename conventions, detector window modes, filter wheel tables, plate scales, and essential caveats.


## Disclaimer

This portal only provides a target-resolved search interface over public metadata. All UVIT Level 2 data products remain hosted and served exclusively by [ISSDC](https://data.issdc.gov.in/as1/data/uvit/).
