# ADR-016: edge protection for both apps, as code.
#
# Not wired to a state backend or CI yet: OpenTofu state, providers and the Vercel projects
# themselves belong to ADR-011, which is not applied. Until then, run locally:
#   cd infra && tofu init && tofu plan -var web_project_id=prj_... -var backoffice_project_id=prj_...

terraform {
  required_providers {
    vercel = {
      source  = "vercel/vercel"
      version = "~> 4.0"
    }
  }
}

variable "web_project_id" {
  type        = string
  description = "Vercel project id of apps/web (cavepro-web)"
}

variable "backoffice_project_id" {
  type        = string
  description = "Vercel project id of apps/backoffice"
}

locals {
  projects = {
    web        = var.web_project_id
    backoffice = var.backoffice_project_id
  }
}

resource "vercel_firewall_config" "app" {
  for_each   = local.projects
  project_id = each.value

  # BotID deep analysis on the routes protected in code (sign-in, sign-up, password reset).
  bot_id_enabled = true

  managed_rulesets {
    bot_protection {
      action = "challenge"
      active = true
    }
  }

  rules {
    # Per-IP ceiling in front of Better Auth's per-account limiter (database storage).
    rule {
      name        = "Auth rate limit"
      description = "ADR-016: 30 requests per minute per IP on /api/auth"
      condition_group = [{
        conditions = [{
          type  = "path"
          op    = "pre"
          value = "/api/auth"
        }]
      }]
      action = {
        action = "rate_limit"
        rate_limit = {
          limit  = 30
          window = 60
          keys   = ["ip"]
          algo   = "fixed_window"
          action = "deny"
        }
        action_duration = "5m"
      }
    }

    # Per-user limit for costly actions, checked in code with
    # assertRateLimit("costly-action", userId) (packages/platform/src/rate-limit.ts).
    # TODO(bastien): confirm the bucketing key Vercel uses for SDK rate-limit rules before applying.
    rule {
      name        = "costly-action"
      description = "ADR-016: per-user limit on costly routes (@vercel/firewall)"
      condition_group = [{
        conditions = [{
          type  = "rate_limit_api_id"
          op    = "eq"
          value = "costly-action"
        }]
      }]
      action = {
        action = "rate_limit"
        rate_limit = {
          limit  = 20
          window = 3600
          keys   = ["ip"]
          algo   = "fixed_window"
          action = "deny"
        }
      }
    }
  }
}
