from fastapi import APIRouter, HTTPException

from app.schemas.ai import FruitQualityRequest
from app.services.fruit_quality import predict_fruit_quality

router = APIRouter(
    prefix="/api/ai",
    tags=["AI Prediction"]
)


@router.post("/predict")
async def predict(request: FruitQualityRequest):
    try:
        result = predict_fruit_quality(
            fruit=request.fruit,
            temperature=request.temperature,
            humidity=request.humidity,
            light=request.light,
            co2=request.co2,
        )

        return {
            "success": True,
            **result
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"AI prediction failed: {str(error)}"
        )