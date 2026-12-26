-- ============================================================
-- DOCODO RLS HARDENING MIGRATION (FORWARD-ONLY)
-- Removes overly permissive USING (true) and IS NULL bypass
-- policies across Growth OS, Partner, Referral, and CommissionLedger.
-- service_role retains full backend access by design.
-- ============================================================

-- ── 1. Growth OS: Remove IS NULL bypasses & USING (true) ─────

-- LeadEntity
DROP POLICY IF EXISTS "lead_entity_owner_all" ON "LeadEntity";
CREATE POLICY "lead_entity_owner_all" ON "LeadEntity"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "Business" b
      WHERE b.id = "LeadEntity"."businessId"
        AND b."ownerId" = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "Business" b
      WHERE b.id = "LeadEntity"."businessId"
        AND b."ownerId" = auth.uid()::text
    )
  );

-- SocialIdentity (via parent LeadEntity -> Business)
DROP POLICY IF EXISTS "social_identity_owner_all" ON "SocialIdentity";
CREATE POLICY "social_identity_owner_all" ON "SocialIdentity"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "LeadEntity" le
      JOIN "Business" b ON b.id = le."businessId"
      WHERE le.id = "SocialIdentity"."leadEntityId"
        AND b."ownerId" = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "LeadEntity" le
      JOIN "Business" b ON b.id = le."businessId"
      WHERE le.id = "SocialIdentity"."leadEntityId"
        AND b."ownerId" = auth.uid()::text
    )
  );

-- LeadGraphEdge (replace USING (true) with owner-scoped via LeadEntity -> Business)
DROP POLICY IF EXISTS "lead_graph_edge_owner_all" ON "LeadGraphEdge";
CREATE POLICY "lead_graph_edge_owner_all" ON "LeadGraphEdge"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "LeadEntity" le
      JOIN "Business" b ON b.id = le."businessId"
      WHERE (le.id = "LeadGraphEdge"."sourceId" OR le.id = "LeadGraphEdge"."targetId")
        AND b."ownerId" = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "LeadEntity" le
      JOIN "Business" b ON b.id = le."businessId"
      WHERE (le.id = "LeadGraphEdge"."sourceId" OR le.id = "LeadGraphEdge"."targetId")
        AND b."ownerId" = auth.uid()::text
    )
  );

-- OpportunityRecord (via parent LeadEntity -> Business)
DROP POLICY IF EXISTS "opportunity_owner_all" ON "OpportunityRecord";
CREATE POLICY "opportunity_owner_all" ON "OpportunityRecord"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "LeadEntity" le
      JOIN "Business" b ON b.id = le."businessId"
      WHERE le.id = "OpportunityRecord"."leadEntityId"
        AND b."ownerId" = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "LeadEntity" le
      JOIN "Business" b ON b.id = le."businessId"
      WHERE le.id = "OpportunityRecord"."leadEntityId"
        AND b."ownerId" = auth.uid()::text
    )
  );

-- SocialListeningSignal (remove leadEntityId IS NULL bypass)
DROP POLICY IF EXISTS "social_listening_owner_all" ON "SocialListeningSignal";
CREATE POLICY "social_listening_owner_all" ON "SocialListeningSignal"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "LeadEntity" le
      JOIN "Business" b ON b.id = le."businessId"
      WHERE le.id = "SocialListeningSignal"."leadEntityId"
        AND b."ownerId" = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "LeadEntity" le
      JOIN "Business" b ON b.id = le."businessId"
      WHERE le.id = "SocialListeningSignal"."leadEntityId"
        AND b."ownerId" = auth.uid()::text
    )
  );

-- ContentAsset (remove businessId IS NULL bypass)
DROP POLICY IF EXISTS "content_asset_owner_all" ON "ContentAsset";
CREATE POLICY "content_asset_owner_all" ON "ContentAsset"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "Business" b
      WHERE b.id = "ContentAsset"."businessId"
        AND b."ownerId" = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "Business" b
      WHERE b.id = "ContentAsset"."businessId"
        AND b."ownerId" = auth.uid()::text
    )
  );

-- AdCampaign (remove businessId IS NULL bypass)
DROP POLICY IF EXISTS "ad_campaign_owner_all" ON "AdCampaign";
CREATE POLICY "ad_campaign_owner_all" ON "AdCampaign"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "Business" b
      WHERE b.id = "AdCampaign"."businessId"
        AND b."ownerId" = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "Business" b
      WHERE b.id = "AdCampaign"."businessId"
        AND b."ownerId" = auth.uid()::text
    )
  );

-- OutreachSequence (via parent LeadEntity -> Business)
DROP POLICY IF EXISTS "outreach_sequence_owner_all" ON "OutreachSequence";
CREATE POLICY "outreach_sequence_owner_all" ON "OutreachSequence"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "LeadEntity" le
      JOIN "Business" b ON b.id = le."businessId"
      WHERE le.id = "OutreachSequence"."leadEntityId"
        AND b."ownerId" = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "LeadEntity" le
      JOIN "Business" b ON b.id = le."businessId"
      WHERE le.id = "OutreachSequence"."leadEntityId"
        AND b."ownerId" = auth.uid()::text
    )
  );

-- AttributionEvent (via parent LeadEntity -> Business)
DROP POLICY IF EXISTS "attribution_event_owner_all" ON "AttributionEvent";
CREATE POLICY "attribution_event_owner_all" ON "AttributionEvent"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "LeadEntity" le
      JOIN "Business" b ON b.id = le."businessId"
      WHERE le.id = "AttributionEvent"."leadEntityId"
        AND b."ownerId" = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "LeadEntity" le
      JOIN "Business" b ON b.id = le."businessId"
      WHERE le.id = "AttributionEvent"."leadEntityId"
        AND b."ownerId" = auth.uid()::text
    )
  );

-- SupervisorRun (remove businessId IS NULL bypass)
DROP POLICY IF EXISTS "supervisor_run_owner_all" ON "SupervisorRun";
CREATE POLICY "supervisor_run_owner_all" ON "SupervisorRun"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "Business" b
      WHERE b.id = "SupervisorRun"."businessId"
        AND b."ownerId" = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "Business" b
      WHERE b.id = "SupervisorRun"."businessId"
        AND b."ownerId" = auth.uid()::text
    )
  );

-- ── 2. Partner, Referral & CommissionLedger Hardening ──────────

-- Partner: replace USING (true) with strict self-email match; writes via service_role
DROP POLICY IF EXISTS "partner_auth_all" ON "Partner";
CREATE POLICY "partner_self_select" ON "Partner"
  FOR SELECT TO authenticated
  USING (lower("email") = lower(coalesce(auth.jwt() ->> 'email', '')));

-- Referral: remove businessId IS NULL bypass
DROP POLICY IF EXISTS "referral_auth_all" ON "Referral";
CREATE POLICY "referral_owner_all" ON "Referral"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "Business" b
      WHERE b.id = "Referral"."businessId"
        AND b."ownerId" = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "Business" b
      WHERE b.id = "Referral"."businessId"
        AND b."ownerId" = auth.uid()::text
    )
  );

-- CommissionLedger: replace USING (true) with partner-scoped read-only; writes via service_role
DROP POLICY IF EXISTS "commission_auth_all" ON "CommissionLedger";
CREATE POLICY "commission_partner_select" ON "CommissionLedger"
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "Partner" p
      WHERE p.id = "CommissionLedger"."partnerId"
        AND lower(p."email") = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );
