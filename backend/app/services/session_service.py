"""Service for chat sessions and message history."""
import logging
import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, select

from app.models.session import ChatMessage, ChatSession
from app.services.ollama_service import OllamaService
from app.utils.prompts import CONVERSATION_TITLE_PROMPT

logger = logging.getLogger(__name__)

MAX_TITLE_TURNS = 3  # try to name the chat from at most the first 3 user messages


def _safe_export_filename(title: str, ext: str) -> str:
    """Build a Content-Disposition-safe filename from a user-controlled
    session title. The title is set by the user (e.g. via
    update_session_title) and was previously interpolated straight into
    the export filename and then into the `Content-Disposition` response
    header — a title containing a `"` or a newline could break out of
    the quoted filename value or smuggle extra header lines. Strip
    anything that isn't safe for a header value / filename instead."""
    cleaned = re.sub(r'[\r\n"\\/:*?<>|]', "_", title or "session").strip()
    cleaned = cleaned[:100].strip("._ ") or "session"
    return f"{cleaned}.{ext}"


class SessionService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_session(
        self,
        mode: str,
        title: Optional[str] = None,
        user_id: Optional[str] = None,
        client_id: Optional[str] = None,
        dataset_id: Optional[str] = None,
        parent_session_id: Optional[str] = None,
        branched_from_message_id: Optional[str] = None,
    ) -> ChatSession:
        clean_mode = (mode or "chat").strip().lower()
        session = ChatSession(
            mode=clean_mode,
            title=(title or f"{clean_mode.title()} Session").strip()[:255] or "Session",
            user_id=user_id,
            client_id=client_id,
            dataset_id=dataset_id,
            parent_session_id=parent_session_id,
            branched_from_message_id=branched_from_message_id,
        )
        self.db.add(session)
        await self.db.commit()
        await self.db.refresh(session)
        return session

    async def list_sessions(
        self,
        mode: Optional[str] = None,
        user_id: Optional[str] = None,
        client_id: Optional[str] = None,
    ) -> List[ChatSession]:
        query = select(ChatSession)
        if mode:
            query = query.where(ChatSession.mode == mode.strip().lower())
        if user_id:
            query = query.where(ChatSession.user_id == user_id)
        if client_id:
            query = query.where(ChatSession.client_id == client_id)
        # Pinned sessions first, then most recently updated
        query = query.order_by(ChatSession.pinned.desc(), ChatSession.updated_at.desc())
        result = await self.db.execute(query)
        return result.scalars().all()

    async def list_sessions_with_count(
        self,
        mode: Optional[str] = None,
        user_id: Optional[str] = None,
        client_id: Optional[str] = None,
    ) -> List[tuple]:
        query = (
            select(ChatSession, func.count(ChatMessage.id).label("message_count"))
            .outerjoin(ChatMessage, ChatMessage.session_id == ChatSession.id)
            .group_by(ChatSession.id)
        )
        if mode:
            query = query.where(ChatSession.mode == mode.strip().lower())
        if user_id:
            query = query.where(ChatSession.user_id == user_id)
        if client_id:
            query = query.where(ChatSession.client_id == client_id)
        query = query.order_by(ChatSession.pinned.desc(), ChatSession.updated_at.desc())
        result = await self.db.execute(query)
        return [(row[0], int(row[1])) for row in result.all()]

    async def get_session(self, session_id: str) -> Optional[ChatSession]:
        query = select(ChatSession).where(ChatSession.id == session_id)
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def list_messages(self, session_id: str, limit: Optional[int] = None) -> List[ChatMessage]:
        query = (
            select(ChatMessage)
            .where(ChatMessage.session_id == session_id)
            .order_by(ChatMessage.created_at.asc())
        )
        if limit:
            query = query.limit(limit)
        result = await self.db.execute(query)
        return list(result.scalars().all())

    # Count how many user turns a session has had so far, used to decide
    # when to stop trying to (re)generate the conversation title.
    async def count_user_messages(self, session_id: str) -> int:
        query = select(func.count(ChatMessage.id)).where(
            ChatMessage.session_id == session_id,
            ChatMessage.role == "user",
        )
        result = await self.db.execute(query)
        return result.scalar_one()

    async def save_message(
        self,
        session_id: str,
        role: str,
        mode: str,
        content: str,
        metadata_json: Optional[Dict[str, Any]] = None,
    ) -> ChatMessage:
        msg = ChatMessage(
            session_id=session_id,
            role=role,
            mode=mode,
            content=content,
            metadata_json=metadata_json,
        )
        self.db.add(msg)
        session = await self.get_session(session_id)
        if session:
            session.updated_at = datetime.now(timezone.utc)
        await self.db.commit()
        await self.db.refresh(msg)
        return msg

    async def update_session_title(
        self,
        session_id: str,
        title: str,
        lock: bool = False,
    ) -> Optional[ChatSession]:
        """Update a session's title.

        `lock=True` marks the title as final — once set, callers (see
        `maybe_generate_session_title` below) must check
        `session.title_locked` before touching it again, so a locked
        title never gets overwritten by later messages.
        """
        session = await self.get_session(session_id)
        if session:
            session.title = title[:255]
            if lock:
                session.title_locked = True
            session.updated_at = datetime.now(timezone.utc)
            await self.db.commit()
            await self.db.refresh(session)
        return session

    async def branch_session(
        self,
        session_id: str,
        branch_from_message_id: str,
        title: Optional[str] = None,
    ) -> Optional[ChatSession]:
        source_session = await self.get_session(session_id)
        if not source_session:
            return None

        messages = await self.list_messages(session_id)
        branch_messages = []
        for message in messages:
            branch_messages.append(message)
            if str(message.id) == str(branch_from_message_id):
                break

        if not branch_messages:
            return None

        new_session = await self.create_session(
            mode=source_session.mode,
            title=(title or f"{source_session.title} Branch").strip()[:255],
            user_id=source_session.user_id,
            client_id=source_session.client_id,
            dataset_id=source_session.dataset_id,
            parent_session_id=source_session.id,
            branched_from_message_id=branch_from_message_id,
        )

        for message in branch_messages:
            await self.save_message(
                session_id=str(new_session.id),
                role=message.role,
                mode=message.mode,
                content=message.content,
                metadata_json=message.metadata_json,
            )

        return new_session

    async def delete_session(self, session_id: str) -> bool:
        session = await self.get_session(session_id)
        if session:
            await self.db.delete(session)
            await self.db.commit()
            return True
        return False

    # ── pin toggle ──────────────────────────────────────────────
    async def set_pinned(self, session_id: str, pinned: bool) -> Optional[ChatSession]:
        session = await self.get_session(session_id)
        if session:
            session.pinned = pinned
            await self.db.commit()
            await self.db.refresh(session)
        return session

    # ── message feedback ────────────────────────────────────────
    async def get_message(self, message_id: str) -> Optional[ChatMessage]:
        query = select(ChatMessage).where(ChatMessage.id == message_id)
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def set_message_feedback(self, message_id: str, feedback: Optional[str]) -> Optional[ChatMessage]:
        if feedback not in (None, "up", "down"):
            raise ValueError("feedback must be 'up', 'down', or null")
        msg = await self.get_message(message_id)
        if msg:
            msg.feedback = feedback
            await self.db.commit()
            await self.db.refresh(msg)
        return msg

    # ── export ──────────────────────────────────────────────────
    async def export_session(self, session_id: str, fmt: str = "json") -> Optional[Dict[str, Any]]:
        """Returns a plain dict/string payload; the API layer decides content-type."""
        session = await self.get_session(session_id)
        if not session:
            return None
        messages = await self.list_messages(session_id, limit=10000)

        if fmt == "markdown":
            lines = [f"# {session.title}", ""]
            for m in messages:
                speaker = "**You**" if m.role == "user" else "**Assistant**"
                lines.append(f"{speaker} ({m.created_at.isoformat()}):")
                lines.append(m.content)
                lines.append("")
            return {
                "content_type": "text/markdown",
                "body": "\n".join(lines),
                "filename": _safe_export_filename(session.title, "md"),
            }

        if fmt == "txt":
            lines = []
            for m in messages:
                speaker = "You" if m.role == "user" else "Assistant"
                lines.append(f"[{speaker}] {m.content}")
            return {
                "content_type": "text/plain",
                "body": "\n\n".join(lines),
                "filename": _safe_export_filename(session.title, "txt"),
            }

        # default: json
        import json as _json
        payload = {
            "session": {
                "id": str(session.id),
                "title": session.title,
                "mode": session.mode,
                "created_at": session.created_at.isoformat(),
                "updated_at": session.updated_at.isoformat(),
            },
            "messages": [
                {
                    "role": m.role,
                    "content": m.content,
                    "feedback": m.feedback,
                    "created_at": m.created_at.isoformat(),
                }
                for m in messages
            ],
        }
        return {
            "content_type": "application/json",
            "body": _json.dumps(payload, indent=2),
            "filename": _safe_export_filename(session.title, "json"),
        }


async def maybe_generate_session_title(
    session_service: SessionService,
    session_id: str,
) -> Optional[str]:
    """Derive the session title from the first few user messages.

    Runs after every assistant turn until either (a) the LLM produces a
    real title, in which case the title is locked immediately, or (b)
    MAX_TITLE_TURNS user messages have passed, in which case whatever
    title we have (LLM-generated or fallback) is locked so it stops
    being overwritten by later messages.

    Shared across every mode (chat, sql, document) — call this after
    saving the assistant's reply, whichever endpoint you're in. Previously
    this only lived in chat.py and only chat-mode sessions ever got a real
    title; sql/document sessions kept their placeholder ("SQL Session",
    "New Conversation", etc.) forever.
    """
    session = await session_service.get_session(session_id)
    if not session or session.title_locked:
        return None

    user_count = await session_service.count_user_messages(session_id)
    all_msgs = await session_service.list_messages(session_id, limit=MAX_TITLE_TURNS * 2)
    user_msgs = [m.content for m in all_msgs if m.role == "user"][:MAX_TITLE_TURNS]
    combined = "\n".join(u.strip() for u in user_msgs if u and u.strip())

    if not combined:
        return None

    is_last_chance = user_count >= MAX_TITLE_TURNS

    try:
        llm = OllamaService()
        title = await llm.generate(
            prompt=CONVERSATION_TITLE_PROMPT.format(context=combined[:1500], response=""),
            system_prompt="You generate concise conversation titles.",
            temperature=0.2,
            max_tokens=128,
            think=False,  # reasoning models can burn the whole 32-64 token
                          # budget on hidden thinking and return an empty
                          # final response for a task this simple
        )
        clean_title = (title or "").strip().strip('"').strip("'")
        clean_title = clean_title.replace("\n", " ").strip()
        if len(clean_title) > 255:
            clean_title = clean_title[:255].rstrip()
        if clean_title:
            # Real LLM title landed -> lock it now, don't wait for turn 3.
            await session_service.update_session_title(session_id, clean_title, lock=True)
            return clean_title
    except Exception as exc:
        logger.warning(f"Failed to generate conversation title for session {session_id}: {exc}")

    fallback = combined[:80].rstrip()
    if len(combined) > 80:
        fallback += "..."
    if fallback:
        # Only lock the fallback once we've used up all our attempts.
        await session_service.update_session_title(session_id, fallback, lock=is_last_chance)
        return fallback

    return None