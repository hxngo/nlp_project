"""Banner generation routes."""
from fastapi import APIRouter, HTTPException
from app.schemas import BannerRequest, BannerResponse
import logging
import json
import re

logger = logging.getLogger(__name__)
router = APIRouter()


def extract_key_insights(data: dict) -> dict:
    """Extract key insights from PDF data."""
    insights = {
        "table_count": 0,
        "chart_count": 0,
        "key_values": [],
        "headers": [],
        "filename": ""
    }
    
    try:
        # Parse JSON if string
        if isinstance(data, str):
            data = json.loads(data)
        
        insights["filename"] = data.get("filename", "문서")
        
        # Count tables and charts
        if "pages" in data:
            for page in data["pages"]:
                if "text_blocks" in page:
                    for block in page["text_blocks"]:
                        block_type = block.get("type", "text")
                        
                        if block_type == "table":
                            insights["table_count"] += 1
                            # Extract headers
                            if "data" in block and isinstance(block["data"], dict):
                                headers = list(block["data"].keys())
                                insights["headers"].extend(headers[:5])  # First 5 headers
                        
                        elif block_type == "chart":
                            insights["chart_count"] += 1
                        
                        # Extract text with numbers (potential key values)
                        text = block.get("text", "")
                        if text:
                            # Find patterns like "2024", "50%", "$100", etc.
                            numbers = re.findall(r'\d+[%$]?|\d{4}', text)
                            insights["key_values"].extend(numbers[:3])
        
        # Remove duplicates
        insights["headers"] = list(set(insights["headers"]))[:5]
        insights["key_values"] = list(set(insights["key_values"]))[:5]
        
    except Exception as e:
        logger.warning(f"Error extracting insights: {e}")
    
    return insights


def generate_title(insights: dict) -> str:
    """Generate meaningful title from insights."""
    filename = insights.get("filename", "문서").replace(".pdf", "")
    table_count = insights.get("table_count", 0)
    chart_count = insights.get("chart_count", 0)
    
    # Create descriptive title
    if table_count > 0 and chart_count > 0:
        return f"📊 {filename} - {table_count}개 테이블, {chart_count}개 차트 분석"
    elif table_count > 0:
        return f"📋 {filename} - {table_count}개 데이터 테이블 추출"
    elif chart_count > 0:
        return f"📈 {filename} - {chart_count}개 차트 시각화"
    else:
        return f"📄 {filename} - 데이터 분석 완료"


def generate_body(insights: dict) -> str:
    """Generate meaningful body text from insights."""
    parts = []
    
    # Add table info
    table_count = insights.get("table_count", 0)
    if table_count > 0:
        headers = insights.get("headers", [])
        if headers:
            header_text = ", ".join(headers[:3])
            parts.append(f"데이터 테이블 {table_count}개를 추출했습니다. 주요 항목: {header_text}")
        else:
            parts.append(f"데이터 테이블 {table_count}개를 추출했습니다.")
    
    # Add chart info
    chart_count = insights.get("chart_count", 0)
    if chart_count > 0:
        parts.append(f"차트 및 그래프 {chart_count}개를 분석했습니다.")
    
    # Add key values
    key_values = insights.get("key_values", [])
    if key_values:
        values_text = ", ".join(key_values[:3])
        parts.append(f"주요 수치: {values_text}")
    
    # Default message if no insights
    if not parts:
        parts.append("PDF 문서를 성공적으로 분석하고 구조화된 데이터를 추출했습니다.")
    
    return " ".join(parts)


@router.post("/banner", response_model=BannerResponse)
async def generate_banner(request: BannerRequest):
    """Generate banner from text."""
    try:
        logger.info(f"Generating banner with style: {request.style}")
        
        # Extract insights from data
        insights = extract_key_insights(request.text)
        
        # Generate title and body
        title = generate_title(insights)
        body = generate_body(insights)
        
        # Generate appropriate CTA
        table_count = insights.get("table_count", 0)
        chart_count = insights.get("chart_count", 0)
        
        if table_count > 0 or chart_count > 0:
            cta = "데이터 탐색하기"
        else:
            cta = "자세히 보기"
        
        # Style-based color palettes
        palettes = {
            "default": {
                "primary": "#3B82F6",
                "secondary": "#1E40AF",
                "background": "#FFFFFF",
                "text": "#111827"
            },
            "dark": {
                "primary": "#8B5CF6",
                "secondary": "#6D28D9",
                "background": "#1F2937",
                "text": "#F9FAFB"
            },
            "nature": {
                "primary": "#10B981",
                "secondary": "#059669",
                "background": "#ECFDF5",
                "text": "#064E3B"
            }
        }
        
        palette = palettes.get(request.style, palettes["default"])
        
        logger.info(f"Generated banner - Title: {title[:50]}...")
        
        return {
            "title": title,
            "body": body,
            "cta": cta,
            "color_palette": palette
        }
    except Exception as e:
        logger.error(f"Error generating banner: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

