import pytest
from app.services.system_prompt_service import SystemPromptService

@pytest.mark.asyncio
async def test_system_prompt_create_or_update(db_session):
    """Test creating and updating system prompts."""
    service = SystemPromptService(db_session)
    
    # Create new CHAT prompt
    p1 = await service.create_or_update(
        prompt_type="CHAT",
        prompt_name="Default Chat",
        prompt_template="You are a helpful assistant."
    )
    assert p1.prompt_type == "CHAT"
    assert p1.prompt_name == "Default Chat"

    # Update existing CHAT prompt
    p2 = await service.create_or_update(
        prompt_type="CHAT",
        prompt_name="Updated Chat",
        prompt_template="You are an expert AI assistant."
    )
    assert p2.id == p1.id
    assert p2.prompt_name == "Updated Chat"
    assert p2.prompt_template == "You are an expert AI assistant."

@pytest.mark.asyncio
async def test_system_prompt_bulk_create_or_update(db_session):
    """Test bulk creating and updating system prompts."""
    service = SystemPromptService(db_session)
    
    prompts_data = [
        {
            "prompt_type": "DOCUMENT_QA",
            "prompt_name": "Doc QA Prompt",
            "prompt_template": "Answer using provided context.",
            "is_active": True,
        },
        {
            "prompt_type": "CHART_CONFIG",
            "prompt_name": "Chart Config Prompt",
            "prompt_template": "Generate JSON chart options.",
            "is_active": True,
        }
    ]
    
    results = await service.bulk_create_or_update(prompts_data)
    assert len(results) == 2
    types = [r.prompt_type for r in results]
    assert "DOCUMENT_QA" in types
    assert "CHART_CONFIG" in types
