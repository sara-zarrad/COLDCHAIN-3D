
from fastapi import APIRouter, HTTPException

from app.services.cold_chain_risk import predict_cold_chain_risk

router = APIRouter(
    prefix="/api/risk",
    tags=["Cold-Chain Risk Prediction"],
)


@router.get("/predict")
async def get_cold_chain_risk():
    try:
        return await predict_cold_chain_risk()

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Cold-chain risk prediction failed: {str(error)}",
        )
