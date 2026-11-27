-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. User Sanitization Policy Presets
CREATE TABLE IF NOT EXISTS public.sanitization_presets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(80) NOT NULL,
    domain VARCHAR(32) NOT NULL CHECK (
        domain IN ('APPLICATION_LOGS', 'SUPPORT_TICKETS', 'HR_RESUMES', 'CLINICAL_NOTES', 'TABULAR_CSV')
    ),
    redaction_mode VARCHAR(24) NOT NULL CHECK (
        redaction_mode IN ('FULL_MASK', 'PARTIAL_MASK', 'PSEUDONYMIZE')
    ),
    enabled_categories JSONB NOT NULL DEFAULT '{
        "EMAIL": true,
        "PHONE": true,
        "IP_ADDRESS": true,
        "IN_PAN": true,
        "IN_AADHAAR": true,
        "CREDIT_CARD": true
    }'::jsonb,
    strict_luhn BOOLEAN NOT NULL DEFAULT true,
    strict_verhoeff BOOLEAN NOT NULL DEFAULT true,
    preserve_csv_structure BOOLEAN NOT NULL DEFAULT true,
    full_mask_style VARCHAR(24) NOT NULL DEFAULT 'CATEGORY_TAG' CHECK (
        full_mask_style IN ('CATEGORY_TAG', 'UNIFORM_BLOCK')
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sanitization_presets_user_id ON public.sanitization_presets(user_id);

-- 2. Anonymized Audit Telemetry Logs (Aggregate Counts Only - Zero Raw PII)
CREATE TABLE IF NOT EXISTS public.anonymized_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    session_label VARCHAR(100) NOT NULL,
    document_domain VARCHAR(32) NOT NULL CHECK (
        document_domain IN ('APPLICATION_LOGS', 'SUPPORT_TICKETS', 'HR_RESUMES', 'CLINICAL_NOTES', 'TABULAR_CSV')
    ),
    file_format VARCHAR(10) NOT NULL CHECK (file_format IN ('TEXT', 'TXT', 'CSV')),
    redaction_mode VARCHAR(24) NOT NULL CHECK (
        redaction_mode IN ('FULL_MASK', 'PARTIAL_MASK', 'PSEUDONYMIZE')
    ),
    total_characters INTEGER NOT NULL CHECK (total_characters >= 0),
    total_entities_redacted INTEGER NOT NULL CHECK (total_entities_redacted >= 0),
    false_positives_filtered INTEGER NOT NULL DEFAULT 0 CHECK (false_positives_filtered >= 0),
    category_counts JSONB NOT NULL DEFAULT '{
        "EMAIL": 0,
        "PHONE": 0,
        "IP_ADDRESS": 0,
        "IN_PAN": 0,
        "IN_AADHAAR": 0,
        "CREDIT_CARD": 0
    }'::jsonb,
    processing_time_ms NUMERIC(10, 2) NOT NULL CHECK (processing_time_ms >= 0),
    ai_compliance_summary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_anonymized_audit_logs_user_id ON public.anonymized_audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_anonymized_audit_logs_created_at ON public.anonymized_audit_logs(created_at DESC);

-- Automatic updated_at trigger for presets
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_presets_updated_at ON public.sanitization_presets;
CREATE TRIGGER set_presets_updated_at
    BEFORE UPDATE ON public.sanitization_presets
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- Row Level Security (RLS) / Data Isolation Rules
ALTER TABLE public.sanitization_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anonymized_audit_logs ENABLE ROW LEVEL SECURITY;

-- Policies for sanitization_presets
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can view own presets') THEN
        CREATE POLICY "Users can view own presets"
            ON public.sanitization_presets FOR SELECT
            USING (auth.uid() = user_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can insert own presets') THEN
        CREATE POLICY "Users can insert own presets"
            ON public.sanitization_presets FOR INSERT
            WITH CHECK (auth.uid() = user_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can update own presets') THEN
        CREATE POLICY "Users can update own presets"
            ON public.sanitization_presets FOR UPDATE
            USING (auth.uid() = user_id)
            WITH CHECK (auth.uid() = user_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can delete own presets') THEN
        CREATE POLICY "Users can delete own presets"
            ON public.sanitization_presets FOR DELETE
            USING (auth.uid() = user_id);
    END IF;
END $$;

-- Policies for anonymized_audit_logs
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can view own audit logs') THEN
        CREATE POLICY "Users can view own audit logs"
            ON public.anonymized_audit_logs FOR SELECT
            USING (auth.uid() = user_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can insert own audit logs') THEN
        CREATE POLICY "Users can insert own audit logs"
            ON public.anonymized_audit_logs FOR INSERT
            WITH CHECK (auth.uid() = user_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can delete own audit logs') THEN
        CREATE POLICY "Users can delete own audit logs"
            ON public.anonymized_audit_logs FOR DELETE
            USING (auth.uid() = user_id);
    END IF;
END $$;
