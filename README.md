# IPL Winning Team Predictor

A Flask web application that estimates batting and bowling win probabilities during an IPL chase using a trained scikit-learn model.

## Deploy on Render

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Riddhi07z/IPL-Prediction)

After deployment, Render provides the public website URL.

## Project features
- Batting team and bowling team selection
- Host city, target, current score and wickets
- Overs entered in cricket notation (for example, `13.2` means 13 overs and 2 balls)
- Batting and bowling win probability estimates
- Runs left, balls left, current run rate and required run rate

## Run locally

```bash
python -m venv .venv
.venv\\Scripts\\activate
pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000`.

## Technology
Python · Flask · pandas · NumPy · scikit-learn · HTML · CSS · JavaScript · Gunicorn

> The output is a model estimate for demonstration and educational purposes, not an official match prediction.
