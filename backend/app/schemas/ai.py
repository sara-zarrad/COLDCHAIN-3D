from pydantic import BaseModel, Field


class FruitQualityRequest(BaseModel):
    fruit: str = Field(
        ...,
        examples=["Orange"],
        description="Fruit type: Orange, Banana, Pineapple or Tomato"
    )
    temperature: float = Field(..., alias="temp")
    humidity: float = Field(..., alias="humidity")
    light: float = Field(..., alias="light")
    co2: float = Field(..., alias="co2")

    class Config:
        populate_by_name = True