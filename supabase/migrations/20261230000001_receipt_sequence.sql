-- Forward-only sequence for monotonic Bill-of-Supply / Tax Invoice numbering (DOC-EMP-026)
CREATE SEQUENCE IF NOT EXISTS "docodo_receipt_seq" START WITH 1001 INCREMENT BY 1;
