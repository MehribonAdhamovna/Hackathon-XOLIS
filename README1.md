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

Forest inspections in Uzbekistan's mountains rely on ground visits, so clearing, fires and construction are found months late. We built an interactive Google Earth Engine app for the Bostanlyk district (Charvak lake shore, Chimgan, Beldersay area) that uses free Sentinel-2 satellite images to find **possible forest loss** between two chosen years (2018 to 2025). A user picks a start and end year, switches between the before and after images, forest / non-forest layers and NDVI, clicks any point to read its greenness (NDVI) in both years, jumps to the five largest loss patches (each with a presumed cause), reads a summary table of hectares per period, and downloads the loss polygons as GeoJSON or Shapefile.

Every polygon carries `year_from`, `year_to`, `area_ha` and a rule-based `presumed_cause` (construction, fire, or logging_or_grazing). The cause is a best guess from simple spectral rules and nearby fire detections, and **it has not been validated**.

All results are labeled "possible loss" and need field validation.

**Not implemented (future work):** monthly dating, radar (Sentinel-1) data, a trained machine-learning classifier, automatic alerts. Loss is dated only to the period between the two chosen years.

## 3. Methodology and data sources

| Item | What we used |
|---|---|
| Study area | Uzbekistan ADM2 district containing the point 70.03 E, 41.56 N, from geoBoundaries (`WM/geoLab/geoBoundaries/600/ADM2`). [Confirm the district name shown in the app.] |
| Satellite images | Sentinel-2 top-of-atmosphere, `COPERNICUS/S2_HARMONIZED`, July to August of each year (10 m). We used this version, not the atmospherically corrected L2A, so that summer 2018 is covered in the same way as later years. |
| Cloud masking | Cloud Score+ (`GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`, band `cs_cdf`, keep pixels with value 0.6 or higher). One median image per year. |
| Greenness | NDVI from bands B8 and B4. |
| Tree mask / forest map | Dynamic World (`GOOGLE/DYNAMICWORLD/V1`) "trees" class in 2018 (mode of June to August). The app also shows a 2025 forest / non-forest layer from the same source. |
| Water exclusion | JRC Global Surface Water (`JRC/GSW1_4/GlobalSurfaceWater`, maximum extent) plus a 60 m shoreline buffer, and Dynamic World water in both years. |
| Terrain shadow mask | SRTM 30 m (`USGS/SRTMGL1_003`) hillshade (sun azimuth 135, elevation 62). Pixels with hillshade of 80 or lower (dark, shaded slopes) are excluded. |
| Loss rule | NDVI above 0.4 in the start year and NDVI change below -0.2 between the two years, inside the tree mask, outside water and outside shaded terrain. |
| Cleaning | Processed at 30 m (EPSG:32642). Patches smaller than 2 connected pixels (0.18 ha) are removed. The rest is vectorized and `area_ha` is calculated. |
| Presumed cause | Mean values of the spectral changes inside each polygon: **construction** if dNDBI is above 0.12 (NDBI from B11 and B8, after minus before); else **fire** if a NASA FIRMS thermal anomaly (`FIRMS`, band T21 above 325 K, between 1 January of the start year and 31 December of the end year) overlaps, or dNBR is above 0.42 (NBR from B8 and B12, before minus after); else **logging_or_grazing**. |
| Comparison data | Hansen Global Forest Change, `UMD/hansen/global_forest_change_2025_v1_13`, loss years 2019 to 2025. |

Thresholds (0.4, -0.2, 0.6, 2 pixels, 80, 0.12, 0.42, 325 K) were chosen by hand and not tuned.

## 4. Software and access

- Google Earth Engine (free account, https://earthengine.google.com) and its Code Editor.
- Google Colab for the validation notebook.
- Python packages in the validation notebook (all pre-installed in Colab): pandas, geopandas, shapely, numpy, Pillow, requests, earthengine-api.

## 5. How to run the prototype and reproduce the results

**A. Earth Engine app (main prototype)**
1. Open https://code.earthengine.google.com and create a new script.
2. Paste the content of `notebooks/gee_app.js` and click **Run**.
3. Use the left panel: choose start and end year, toggle layers (top-right Layers menu), click the map, press "Find 5 largest patches", "Prepare download" and "Show summary table".
4. The script defines export tasks. Open the **Tasks** tab and click **Run** to save to Google Drive: the raster map (GeoTIFF: 0 non-forest, 1 forest, 2 loss), the loss polygons (GeoJSON and Shapefile) and the summary table (CSV).
5. App links: https://uzspace-hackathon-xolis.projects.earthengine.app/view/app-xolis and https://sarrdor.users.earthengine.app/view/bostanlyk [Keep only the link that shows the final version.]

**B. Validation notebook**
1. Open `notebooks/validation_notebook.ipynb` in Google Colab.
2. Part A: upload the loss polygons. It creates 80 random points (seed 42) and picture sheets of the first 50 points (2018 and 2025 side by side).
3. Labels for P001 to P050 are in `outputs/labels_50_points.csv`.
4. Part B: put your Earth Engine project name in the Hansen cell, then run the last cell to calculate the table in section 6.

## 6. Results and validation

**Output files (folder `outputs/`).**

| File | What it is |
|---|---|
| `2_loss_2018_2025_geojson.geojson`, `2_loss_2018_2025_shp.zip` | Loss polygons of the **final** script version (`year_from`, `year_to`, `area_ha`, `presumed_cause`) |
| `1_bostanlyk_forest_loss_raster_2018_2025.tif` | Raster map of the final version (0 non-forest, 1 forest, 2 loss) |
| `3_bostanlyk_summary_loss_table.csv` | Loss in hectares per period |
| `loss_2018_2025_geojson.geojson` | Loss polygons of the **first** script version. The validation sample was drawn from this file |
| `labels_50_points.csv` | Reference labels for points P001 to P050 |
| `validation_results.csv`, `validation_points_final.csv` | Validation of the first version |
| `validation_results_final.csv` | Validation re-scored against the final version |

**Loss area.** [PASTE THE 2018-2025 HECTARES FROM THE SUMMARY TABLE.] Per-period values are in the summary CSV.

**Presumed cause counts (2018-2025).** [PASTE COUNTS AND HECTARES PER CAUSE.]

**Sample check.** The check points were drawn at random from the loss polygons of an **earlier version** of the script (patches of 10 pixels or more, no shadow mask, no cause): 40 points inside loss shapes and 40 outside, fixed seed 42. The first 50 points (P001 to P050) were labeled by an AI assistant (Claude) interpreting side-by-side July to August Sentinel-2 images from 2018 and 2025, blind to the tool's output. 11 points were uncertain (seasonal browning, shadow, mixed land) and are excluded from the scores. The labels were kept fixed, and the final polygons were then tested point by point (is the point inside a loss polygon?).

[PASTE THE RE-SCORED TABLE FOR THE FINAL VERSION, in the same format as below.]

| | Our tool (final version) | Hansen GFC (2019-2025) |
|---|---|---|
| Correct detections | [ ] | [ ] |
| False positives | [ ] | [ ] |
| Missed loss | [ ] | [ ] |
| Correct no-loss | [ ] | [ ] |
| Uncertain (excluded) | [ ] | [ ] |
| Precision | [ ] | [ ] |
| Recall | [ ] | [ ] |
| F1 | [ ] | [ ] |

These numbers describe **only the checked sample points**, not the whole district. Recall is inflated by the sampling design (half the points were drawn inside the earlier loss shapes, and the outside points were mostly arid or rocky ground). Patches that exist only in the final version (0.18 to 0.9 ha, which the earlier version removed) were not sampled, so they are **not validated**. The cause classification was **not validated**. Hansen's precision rests on very few detections.

**Reviewer check.** A team member independently reviewed 10 of the 50 labels (P002, P004, P010, P017, P021, P029, P033, P036, P043, P048) and agreed with all 10. This is a small review and does not make the labels ground truth.

## 7. Limitations

- **Presumed cause is a guess.** The rules are hand-set and unvalidated. The NASA FIRMS fire layer has a coarse resolution (about 1 km), so a fire detection near a patch does not prove that the patch burned.
- **Shaded slopes are excluded.** The hillshade mask removes dark north-facing slopes from both the forest layer and the loss layer, so real loss on those slopes can be missed.
- **Small patches are noisy.** Keeping patches of only 2 connected 30 m pixels (0.18 ha) lets in more speckle than larger thresholds. Detection works on a 30 m grid, so single trees and clearings under about 0.18 ha are not found.
- **False positives.** In the earlier-version sample, four points flagged as loss showed no visible tree loss (P009, P025, P033, P047): dark rocky or shaded slopes and gully vegetation that turned slightly browner. Terrain shadow and seasonal dryness can look like a drop in greenness.
- **Seasonal effects.** Several slopes look green in 2018 and brown in 2025, which may be a dry summer and not tree loss.
- **Reference labels are not fully independent.** They come from 10 m Sentinel-2 pictures (the same satellite family as the detection) and were interpreted by an AI assistant. Google Earth historical imagery was tried but was often snow-covered, mis-dated or ended in 2023 for mountain points.
- **Tree mask is fixed to 2018** and comes from Dynamic World, which can miss sparse trees such as juniper.
- **Top-of-atmosphere images** (L1C) were used, which adds some atmospheric noise.
- **Small sample.** 12 loss points are too few for reliable accuracy statistics.
- Loss is dated only to the chosen period, not to a year or month.

## 8. Disclosure of AI-assisted components

We used **Claude (Anthropic)** and [other tools, if any] during the hackathon:

- **Earth Engine app script:** written with AI assistance. The team ran it in the Code Editor, checked the maps and exports, and [describe what you changed or chose, e.g. the study area, years, thresholds].
- **Validation notebook (point sampling, picture sheets, Precision/Recall/F1):** written with AI assistance. The team ran it and checked the output.
- **Reference labels for 50 points:** produced by Claude from the picture sheets, blind to the tool's output, then partly reviewed by a team member (see section 6).
- **README and presentation text:** drafted with AI assistance and edited by the team.

AI output alone is not evidence. The numbers in this repository come from running the code on real satellite data. See `AI_LOG.md` for details.
