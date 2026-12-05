Bostanlyk Deforestation Monitor

Team name: XOLIS
Selected challenge: Challenge 4: Deforestation Detection
Event: Uzspace Hackathon, 5-6 December 2026

1. Team members and roles
   Sardor Khakimjanov - Satellite data processing 
   Gulruxsor Jamoliddinova - Satellite data processing / loss shapes 
   Dilnoza Ergasheva - Validation and data analysis 
   Bekmurod Ergashev - Prototype 
   Mehribon Hakimjonova - Documentation, GitHub, presentation 

2. Project description and proposed solution

Forest inspections in Uzbekistan's mountains are done on the ground, so
problems are found months late. We use free Sentinel-2 satellite images to
find places where forest was lost between 2018 and 2025 in the Bostanlyk
district (Charvak lake shore, Chimgan, Beldersay), measure the lost area in
hectares, and give each loss a presumed cause.

3. Methodology and data sources
- Area of interest: Bostanlyk
- Images: Sentinel-2, July-August only (avoids snow and dry grass).
  Dataset used: [exact Earth Engine ID, e.g. L2A or L1C, and why]
- Greenness: NDVI for 2018 and 2025. Forest = NDVI above [value].
- Loss = forest in 2018 and not forest in 2025.
- Small patches below [size] ha removed.
- Presumed cause: simple rules using [road distance / patch size / fire points].
- Comparison data: Hansen Global Forest Change [exact version].
- Other data: [roads from OpenStreetMap, district boundary from ...]

4. Software and dependencies
- Google Earth Engine (free account needed for the notebook)
- Google Colab
- Python packages: see `requirements.txt`

## 5. How to run and reproduce
1. Open `notebooks/[notebook name].ipynb` in Google Colab.
2. Put your Earth Engine project name in the first cell.
3. Run all cells in order.
4. Results are saved to `outputs/`.

(Optional app: `pip install -r requirements.txt` then `streamlit run app.py`.)

## 6. Validation
- Number of check points: [n]
- Results (counts): correct detections [ ], false positives [ ],
  missed loss [ ], correct no-loss [ ], uncertain [ ]
- Precision [ ], Recall [ ], F1 [ ]
- Comparison with Hansen: [short result]
These numbers describe only the checked sample points, not the whole district.

## 7. Limitations
[Shadows on steep slopes, sparse trees, cause is a guess, Hansen is 30 m,
imagery version, small sample, anything else the team found.]

## 8. Disclosure of AI-assisted components
We used Claude (Anthropic) for [writing code for the notebook and app, explaining
methods, drafting documentation]. Our own contribution: [we ran every step,
checked results on the map, chose thresholds, labeled validation points by
hand, and wrote this README]. Details are in `AI_LOG.md`.
