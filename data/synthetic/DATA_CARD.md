# Dataset Card: VIT Student Academic Risk Synthetic Cohort

## 1. Summary
- **Dataset Name**: `student_risk_train.csv`
- **Volume**: 3,000 student rows
- **Institution Context**: Vishwakarma Institute of Technology (VIT), Pune - Department of Computer Engineering (Divisions SEDA-A / SEDA-B).
- **Target Variable**: `risk_level` (Multinomial: `Low`, `Medium`, `High`)
- **Generation Engine**: Calibrated latent structural equation model with realistic backlog rates (intercept -1.2, mean ~0.4) and calibrated noise ensuring 0.78-0.90 CV macro-F1.

## 2. Intended Use
- Development and validation of early-intervention risk prediction models and SHAP-based feature attribution.
- Training models for early academic support. **Non-punitive application only.**

## 3. Known Limitations
- **Synthetic Simulator Artifacts**: Evaluation metrics describe the synthetic simulator dynamics and do not represent actual live VIT students.
- **Audit Columns**: `division` and `gender` are purely randomized audit fields with zero causal weights, designed specifically to verify fairness consistency across subgroups.
