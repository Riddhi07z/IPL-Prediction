# IPL Winning Team Predictor

A Flask web application that estimates batting and bowling win probabilities during an IPL chase using a trained scikit-learn model.

## Deploy on Render

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Riddhi07z/IPL-Prediction)

The source bundle is stored in `IPL_Winning_Team_Predictor_Render_Ready.zip`. The Render build configuration extracts the bundle and installs its pinned Python dependencies.

After deploying, Render will provide the public website URL.

## Project features
- Batting team and bowling team selection
- Host city, target, current score and wickets
- Cricket-notation overs input (for example, `13.2` means 13 overs and 2 balls)
- Batting and bowling win probability estimates
- Runs left, balls left, current run rate and required run rate

## Stack
Python · Flask · pandas · NumPy · scikit-learn · HTML · CSS · JavaScript · Gunicorn

## Notes
This is an educational model estimate, not an official match prediction. The pre-trained model is loaded from `pipe.pkl` inside the source bundle. The pinned scikit-learn version is kept consistent with the model's saved format.
