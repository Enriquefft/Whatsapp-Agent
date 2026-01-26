-- Migration: Create routing_analytics table for PostgreSQL
-- Description: Analytics tracking for agent routing decisions
-- Date: 2026-01-22

-- Create routing_analytics table
CREATE TABLE IF NOT EXISTS routing_analytics (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  conversation_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('intent_detected', 'tool_selected', 'flow_routed')),
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for query performance
CREATE INDEX IF NOT EXISTS routing_analytics_conversation_id_idx
  ON routing_analytics (conversation_id);

CREATE INDEX IF NOT EXISTS routing_analytics_event_type_idx
  ON routing_analytics (event_type);

CREATE INDEX IF NOT EXISTS routing_analytics_timestamp_idx
  ON routing_analytics (timestamp);

-- Optional: Create composite index for common queries
CREATE INDEX IF NOT EXISTS routing_analytics_conversation_event_idx
  ON routing_analytics (conversation_id, event_type);

-- Add comment for documentation
COMMENT ON TABLE routing_analytics IS 'Tracks agent routing decisions for learning and optimization';
COMMENT ON COLUMN routing_analytics.conversation_id IS 'Unique identifier for the conversation';
COMMENT ON COLUMN routing_analytics.event_type IS 'Type of routing event: intent_detected, tool_selected, or flow_routed';
COMMENT ON COLUMN routing_analytics.timestamp IS 'When the event occurred';
COMMENT ON COLUMN routing_analytics.data IS 'Event-specific data stored as JSONB for efficient querying';
