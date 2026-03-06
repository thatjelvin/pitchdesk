// MongoDB initialization script for Outpitch
// This runs when the container is first created

db = db.getSiblingDB('outpitch');

db.createCollection('agencies');
db.createCollection('users');
db.createCollection('accounts');
db.createCollection('sessions');
db.createCollection('verification_tokens');
db.createCollection('workspaces');
db.createCollection('workspace_members');
db.createCollection('workspace_configs');
db.createCollection('example_emails');
db.createCollection('guardrails');
db.createCollection('prospects');
db.createCollection('signals');
db.createCollection('emails');
db.createCollection('email_versions');
db.createCollection('approvals');
db.createCollection('campaigns');
db.createCollection('campaign_emails');
db.createCollection('ai_usage');
db.createCollection('audit_logs');

print('OutPitch MongoDB collections initialized');
