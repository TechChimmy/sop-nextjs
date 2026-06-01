# =============================================================================
# SOP Platform Authorization Policy (OPA / Rego)
# =============================================================================
# 
# This policy defines the core authorization rules for the SOP platform.
# It is evaluated by the Topaz authorizer engine on every authorization
# request from the Next.js API layer.
#
# Architecture:
#   - Default Deny (Fail Closed)
#   - RBAC (Role-Based Access Control)
#   - ReBAC (Relationship-Based Access Control - Future Proofing)
#
# Input Structure:
#   input.user.id          — User UUID
#   input.user.role        — User's role string
#   input.resource.type    — Resource type (content, entity, folder)
#   input.resource.id      — Resource UUID (optional)
#   input.action           — Action being performed (read, write, delete, etc.)
# =============================================================================

package sop

import rego.v1

# -----------------------------------------------------------------------------
# 1. DEFAULT DENY
# -----------------------------------------------------------------------------
# Secure by default. Unless a rule below explicitly evaluates to `true`,
# the request will be denied (HTTP 403).
default allowed := false

# -----------------------------------------------------------------------------
# 2. ROLE-BASED ACCESS CONTROL (RBAC)
# -----------------------------------------------------------------------------

# --- Admin ---
# Admins have absolute full access to all actions and resources.
allowed if {
    input.user.role == "admin"
}

# --- SME / Author ---
# SMEs can read, write (create/edit), and submit content workflows.
allowed if {
    input.user.role == "sme"
    input.action in ["read", "write", "submit"]
    input.resource.type in ["content", "entity", "folder", "accelerator"]
}

# SMEs can delete content, but ONLY if they are the explicit owner of it.
# (This acts as a fallback if the API sends owner_id, but the ReBAC pattern below is preferred)
allowed if {
    input.user.role == "sme"
    input.action == "delete"
    input.resource.type == "content"
    input.resource.owner_id == input.user.id
}

# --- Reviewer ---
# Reviewers have read access to all resources.
allowed if {
    input.user.role == "reviewer"
    input.action == "read"
    input.resource.type in ["content", "entity", "folder", "accelerator"]
}

# Reviewers are strictly scoped to workflow transition actions.
allowed if {
    input.user.role == "reviewer"
    input.action in ["review", "approve", "reject"]
    input.resource.type == "content"
}

# --- Publisher ---
# Publishers have read access to all resources.
allowed if {
    input.user.role == "publisher"
    input.action == "read"
    input.resource.type in ["content", "entity", "folder", "accelerator"]
}

# Publishers are strictly scoped to the final publish action.
allowed if {
    input.user.role == "publisher"
    input.action == "publish"
    input.resource.type == "content"
}

# --- Consumer ---
# Consumers have read-only access to published materials.
# (Note: In a real system, the API layer should filter out non-published drafts for consumers, 
# or we would enforce it here by passing resource.status = "published" in the input).
allowed if {
    input.user.role == "consumer"
    input.action == "read"
    input.resource.type in ["content", "entity", "folder", "accelerator"]
}

# -----------------------------------------------------------------------------
# 3. RELATIONSHIP-BASED ACCESS CONTROL (ReBAC) - Future Proofing
# -----------------------------------------------------------------------------
# This demonstrates how we can scale policies beyond simple roles. 
# By leveraging Topaz Directory built-in functions, we can check relationships
# dynamically without hardcoding them in the application logic.

# Example: Allow a user to edit ('write') a resource if they are explicitly
# designated as an 'editor' or 'owner' in the Topaz Directory graph,
# REGARDLESS of their global RBAC role.
#
# Uncomment and implement when Directory synchronization is fully populated:
#
# allowed if {
#     input.action in ["write", "delete"]
#     input.resource.id != "" # Ensure we actually have a target resource ID
#     
#     # Query the Topaz Directory V3 built-ins
#     ds.check({
#         "subject_type": "user",
#         "subject_id": input.user.id,
#         "relation": "owner",       # Or "editor"
#         "object_type": input.resource.type,
#         "object_id": input.resource.id
#     })
# }

# -----------------------------------------------------------------------------
# 4. ROUTE-LEVEL ACCESS (Middleware Support)
# -----------------------------------------------------------------------------
# These rules map URL paths directly to allowed roles for Next.js middleware.
default allowed_route := false

allowed_route if {
    input.user.role == "admin"
}

allowed_route if {
    input.user.role in ["sme", "admin"]
    startswith(input.path, "/sme")
}

allowed_route if {
    input.user.role in ["reviewer", "admin"]
    startswith(input.path, "/reviewer")
}

allowed_route if {
    input.user.role in ["publisher", "admin"]
    startswith(input.path, "/publisher")
}

allowed_route if {
    input.user.role in ["admin", "sme", "reviewer", "publisher", "consumer"]
    startswith(input.path, "/consumer")
}

# API routes are delegated to the specific `allowed` rule via `withAuthz` wrappers.
allowed_route if {
    startswith(input.path, "/api/")
}
