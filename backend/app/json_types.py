"""Shared names for decoded JSON, so payload types read the same everywhere."""

from typing import Any

type JsonObject = dict[str, Any]
"""A decoded JSON object: a provider payload, or the verified facts handed to a prompt."""
