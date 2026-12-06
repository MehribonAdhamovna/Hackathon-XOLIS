# Bostanlyk Deforestation Monitor

**Team name:** XOLIS
**Selected challenge:** Challenge 4: Deforestation Detection
**Event:** Uzspace Hackathon, 5-6 December 2026

## 1. Team members and roles

| Name | Role |
|---|---|
| Gulruxsor Jamoliddinova | Prototype: Earth Engine app and satellite processing |
| Sardor Khakimjanov | Prototype and project video |
| Bekmurod Ergashev | Prototype, project video and pitch |
| Mehribon Hakimjonova | Validation and documentation (GitHub repository, README) |
| Dilnoza Ergasheva | Presentation (slides) and validation |

## 2. Project description and proposed solution

Forest inspections in Uzbekistan's mountains rely on ground visits, so clearing, fires and construction are found months late. We built an interactive Google Earth Engine app for the Bostanlyk district (Charvak lake shore, Chimgan, Beldersay area) that uses free Sentinel-2 satellite images to find **possible forest loss** between two chosen years (2018 to 2026 available). A user picks a start and end year, compares the two summer images with a swipe slider, clicks any point to read its greenness (NDVI) in both years, jumps to the five largest loss patches, reads a summary table of hectares per period, and downloads the loss shapes as GeoJSON or Shapefile.

All results are labeled "possible loss" and need field validation.

**What this prototype does not do (future work):** classify the cause of loss (logging, fire, construction), date loss by month, use radar data, or export a tree-cover GeoTIFF. Loss is dated only to the period between the two chosen years.

## 3. Methodology and data sources

| Item | What we used |
|---|---|
| Study area | Uzbekistan ADM2 district containing the point 70.03 E, 41.56 N, from geoBoundaries (`WM/geoLab/geoBoundaries/600/ADM2`). [Confirm the district name shown in the app.] |
| Satellite images | Sentinel-2 top-of-atmosphere, `COPERNICUS/S2_HARMONIZED`, July to August of each year. We used this version (not the atmospherically corrected L2A) because it covers summer 2018 consistently with later years. |
| Cloud masking | Cloud Score+ (`GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`, band `cs_cdf`, keep pixels with value 0.6 or higher). One median image per year. |
| Greenness | NDVI from bands B8 and B4. |
| Water exclusion | JRC Global Surface Water (`JRC/GSW1_4/GlobalSurfaceWater`, maximum extent) plus a 60 m shoreline buffer, and Dynamic World water in both years. |
| Tree mask | Dynamic World (`GOOGLE/DYNAMICWORLD/V1`) "trees" class in 2018 (mode of June to August). |
| Loss rule | NDVI above 0.4 in the start year and NDVI change below -0.2 between the two years, inside the tree mask and outside water. |
| Cleaning | Processed at 30 m (EPSG:32642). Patches smaller than 10 connected pixels (about 0.9 ha) are removed. The remainder is vectorized and `area_ha` is calculated. |
| Comparison data | Hansen Global Forest Change, `UMD/hansen/global_forest_change_2025_v1_13`, loss years 2019 to 2025. |

Thresholds (0.4, -0.2, 0.6, 10 pixels) were chosen by hand and not tuned.

## 4. Software and access

- Google Earth Engine (free account, https://earthengine.google.com) and its Code Editor.
- Google Colab for the validation notebook.
- Python packages in the validation notebook (all pre-installed in Colab): pandas, geopandas, shapely, numpy, Pillow, requests, earthengine-api.

## 5. How to run the prototype and reproduce the results

**A. Earth Engine app (main prototype)**
1. Open https://code.earthengine.google.com and create a new script.
2. Paste the content of `notebooks/gee_app.js` and click **Run**.
3. Use the left panel: choose start and end year, drag the slider, click the map, press "Find 5 largest patches", "Prepare download" and "Show summary table".
4. The script also contains two export tasks. Open the **Tasks** tab and click **Run** to save `loss_2018_2025` as GeoJSON and Shapefile to Google Drive.
5. App links: https://uzspace-hackathon-xolis.projects.earthengine.app/view/app-xolis (main) and https://sarrdor.users.earthengine.app/view/bostanlyk (second published version).

**B. Validation notebook**
1. Open `notebooks/validation_notebook.ipynb` in Google Colab.
2. Part A: upload `outputs/loss_2018_2025_geojson.geojson`. It creates 80 random points (40 inside loss shapes, 40 outside, fixed seed 42), and picture sheets of the first 50 points (2018 and 2025 side by side).
3. Labels for P001 to P050 are in `outputs/labels_50_points.csv`.
4. Part B: put your Earth Engine project name in the Hansen cell, then run the last cell to reproduce the table below.

## 6. Results and validation

**Output files** (folder `outputs/`): `loss_2018_2025_geojson.geojson` (loss polygons with `year_from`, `year_to`, `area_ha`), `validation_results.csv`, `validation_points_final.csv`.

[PASTE THE HECTARES FROM THE APP'S SUMMARY TABLE FOR 2018-2025 HERE.]

**Sample check.** 50 points (P001 to P050) from the random sample were labeled using side-by-side July to August Sentinel-2 pictures from 2018 and 2025, with the labeler blind to the tool's output. 11 points were uncertain (seasonal browning, shadow, mixed land) and are excluded from the scores below.

| | Our tool | Hansen GFC (2019-2025) |
|---|---|---|
| Correct detections | 12 | 1 |
| False positives | 4 | 0 |
| Missed loss | 0 | 11 |
| Correct no-loss | 23 | 27 |
| Uncertain (excluded) | 11 | 11 |
| Precision | 0.75 | 1.00 |
| Recall | 1.00 | 0.08 |
| F1 | 0.86 | 0.15 |

These numbers describe **only the checked sample points**, not the whole district. Recall is inflated by the sampling design (half the points were drawn inside our own loss shapes, and the "outside" points were mostly arid or rocky ground). Hansen's precision of 1.00 rests on a single detection. Hansen's 30 m resolution and its focus on tall tree cover explain part of why it missed local clearings.

**Reviewer check.** A team member independently reviewed 10 of the 50 labels (P002, P004, P010, P017, P021, P029, P033, P036, P043, P048) and agreed with all 10. This is a small review and does not make the labels ground truth.

## 7. Limitations

- **Cause not classified.** The prototype shows possible loss only.
- **Minimum patch about 0.9 ha** because loss is processed at 30 m, so the 0.1 to 0.5 ha goal of the brief is not reached.
- **False positives.** Four sampled points flagged as loss showed no visible tree loss (P009, P025, P033, P047). They were dark rocky or shaded slopes, and gully vegetation that turned slightly browner in 2025. Terrain shadow and seasonal dryness can look like a drop in greenness.
- **Seasonal effects.** Several slopes look green in 2018 and brown in 2025, which may be a dry summer and not tree loss.
- **Reference labels are not fully independent.** They come from 10 m Sentinel-2 pictures (the same satellite family as the detection) and were interpreted by an AI assistant. Google Earth historical imagery was tried but was often snow-covered, mis-dated or ended in 2023 for mountain points.
- **Tree mask is fixed to 2018** and comes from Dynamic World, which can miss sparse trees such as juniper.
- **Top-of-atmosphere images** (L1C) were used, which adds some atmospheric noise.
- **Small sample.** 12 loss points are too few for reliable accuracy statistics.
- Loss is dated only to the chosen period, not to a year or month.

## 8. Disclosure of AI-assisted components

We used **Claude (Anthropic)** and [other tools, if any] during the hackathon:

- **Earth Engine app script:** written with AI assistance. The team ran it in the Code Editor, checked the maps and exports, and [describe what you changed or chose, e.g. the study area and years].
- **Validation notebook (point sampling, picture sheets, Precision/Recall/F1):** written with AI assistance. The team ran it and checked the output.
- **Reference labels for 50 points:** produced by Claude from the picture sheets, blind to the tool's output, then partly reviewed by a team member (see section 6).
- **README and presentation text:** drafted with AI assistance and edited by the team.

AI output alone is not evidence. The numbers in this repository come from running the notebooks on real satellite data. See `AI_LOG.md` for details.
