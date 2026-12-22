// Auto-generated from live capture of https://mcp.linear.app/mcp (linear-agent v0.1.0) on 2026-12-22
// Verified against live workspace Robin Lab (https://linear.app/robin-lab) and https://api.linear.app/graphql.
import type { McpContractBug, McpSkillGroup, McpToolRecord } from "../lib/contracts";

export const CAPTURE_METADATA = {
  capturedAt: "2026-12-22T20:13:00Z",
  mcpEndpoint: "https://mcp.linear.app/mcp",
  mcpReadonlyEndpoint: "https://mcp.linear.app/mcp/readonly",
  serverName: "linear-agent",
  serverVersion: "0.1.0",
  linearClientVersion: "v1.102637.0",
  totalTools: 138,
  totalBytes: 520564,
  totalEstTokens: 130141,
  readonlyTools: 44,
  readonlyBytes: 133807,
  readOnlyAnnotatedCount: 46,
  destructiveAnnotatedCount: 92,
  nonDestructiveWriteCount: 0,
  misclassifiedNonDestructiveCount: 36,
  richTextSkillRefCount: 7,
  readSkillGuideAllowedEnum: ["entity-filtering", "custom-views"] as const,
};

export const LIVE_MCP_TOOLS: McpToolRecord[] = [
  {
    "name": "ListIssueLabels",
    "skill": "issue-labels",
    "bytes": 4316,
    "estTokens": 1079,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "view",
      "name",
      "includeGroups",
      "limit",
      "skip",
      "orderBy",
      "archiveMode",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateIssueLabel",
    "skill": "issue-labels",
    "bytes": 1980,
    "estTokens": 495,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "name",
      "color",
      "description",
      "parent",
      "isGroup",
      "groupType",
      "team"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateIssueLabel",
    "skill": "issue-labels",
    "bytes": 2018,
    "estTokens": 504,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "label",
      "name",
      "color",
      "description",
      "parent",
      "isGroup",
      "groupType"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteIssueLabel",
    "skill": "issue-labels",
    "bytes": 785,
    "estTokens": 196,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "label"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "MergeIssueLabels",
    "skill": "issue-labels",
    "bytes": 1294,
    "estTokens": 324,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "sourceLabel",
      "targetLabel"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "RetireIssueLabel",
    "skill": "issue-labels",
    "bytes": 920,
    "estTokens": 230,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "label"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "RestoreIssueLabel",
    "skill": "issue-labels",
    "bytes": 893,
    "estTokens": 223,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "label"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListProjectLabels",
    "skill": "project-labels",
    "bytes": 4255,
    "estTokens": 1064,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "view",
      "name",
      "orderBy",
      "includeGroups",
      "limit",
      "skip",
      "archiveMode",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateProjectLabel",
    "skill": "project-labels",
    "bytes": 1996,
    "estTokens": 499,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "name",
      "color",
      "description",
      "parent",
      "isGroup",
      "groupType",
      "team"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateProjectLabel",
    "skill": "project-labels",
    "bytes": 2034,
    "estTokens": 508,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "label",
      "name",
      "color",
      "description",
      "parent",
      "isGroup",
      "groupType"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteProjectLabel",
    "skill": "project-labels",
    "bytes": 800,
    "estTokens": 200,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "label"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "MergeProjectLabels",
    "skill": "project-labels",
    "bytes": 1320,
    "estTokens": 330,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "sourceLabel",
      "targetLabel"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "RetireProjectLabel",
    "skill": "project-labels",
    "bytes": 926,
    "estTokens": 232,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "label"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "RestoreProjectLabel",
    "skill": "project-labels",
    "bytes": 899,
    "estTokens": 225,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "label"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListInitiativeLabels",
    "skill": "initiative-labels",
    "bytes": 3175,
    "estTokens": 794,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "name",
      "orderBy",
      "includeGroups",
      "limit",
      "skip",
      "archiveMode",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateInitiativeLabel",
    "skill": "initiative-labels",
    "bytes": 1510,
    "estTokens": 378,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "name",
      "color",
      "description",
      "parent",
      "isGroup",
      "groupType"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateInitiativeLabel",
    "skill": "initiative-labels",
    "bytes": 2049,
    "estTokens": 512,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "label",
      "name",
      "color",
      "description",
      "parent",
      "isGroup",
      "groupType"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteInitiativeLabel",
    "skill": "initiative-labels",
    "bytes": 816,
    "estTokens": 204,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "label"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "MergeInitiativeLabels",
    "skill": "initiative-labels",
    "bytes": 1341,
    "estTokens": 335,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "sourceLabel",
      "targetLabel"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "RetireInitiativeLabel",
    "skill": "initiative-labels",
    "bytes": 935,
    "estTokens": 234,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "label"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "RestoreInitiativeLabel",
    "skill": "initiative-labels",
    "bytes": 908,
    "estTokens": 227,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "label"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateUserSkill",
    "skill": "manage-user-skills",
    "bytes": 2649,
    "estTokens": 662,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "title",
      "body",
      "teamId"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateUserSkill",
    "skill": "manage-user-skills",
    "bytes": 3871,
    "estTokens": 968,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "id",
      "title",
      "body",
      "teamId"
    ],
    "referencesRichTextSkill": true,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteUserSkill",
    "skill": "manage-user-skills",
    "bytes": 784,
    "estTokens": 196,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "id"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "ListEligibleTeamsForSkillSharing",
    "skill": "manage-user-skills",
    "bytes": 594,
    "estTokens": 148,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListUserSkills",
    "skill": "manage-user-skills",
    "bytes": 2770,
    "estTokens": 692,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "limit",
      "skip",
      "scope",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "GetWorkspaceUsageCreditBalance",
    "skill": "workspace-ai-usage",
    "bytes": 990,
    "estTokens": 248,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "limit",
      "cursor"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "GetWorkspaceUsageSpend",
    "skill": "workspace-ai-usage",
    "bytes": 5692,
    "estTokens": 1423,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "startsAt",
      "endsAt",
      "filter",
      "limit",
      "cursor",
      "groupBy",
      "interval",
      "timeZone"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListWorkspaceUsageSessions",
    "skill": "workspace-ai-usage",
    "bytes": 5306,
    "estTokens": 1326,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "startsAt",
      "endsAt",
      "filter",
      "limit",
      "cursor"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListTeams",
    "skill": "teams",
    "bytes": 3482,
    "estTokens": 870,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "query",
      "includeRetired",
      "owners",
      "limit",
      "skip",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListTeamMembers",
    "skill": "teams",
    "bytes": 3080,
    "estTokens": 770,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "team",
      "limit",
      "skip",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateTeam",
    "skill": "teams",
    "bytes": 2696,
    "estTokens": 674,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "name",
      "key",
      "description",
      "icon",
      "color",
      "private",
      "timezone",
      "cyclesEnabled",
      "triageEnabled",
      "parentTeam",
      "copySettingsFromTeam"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateTeam",
    "skill": "teams",
    "bytes": 1909,
    "estTokens": 477,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "team",
      "name",
      "key",
      "description",
      "icon",
      "color",
      "private",
      "timezone",
      "triageEnabled",
      "allMembersCanJoin"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "AddTeamMember",
    "skill": "teams",
    "bytes": 1828,
    "estTokens": 457,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "team",
      "user",
      "email",
      "owner"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "BulkAddTeamMember",
    "skill": "teams",
    "bytes": 2326,
    "estTokens": 582,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "memberships"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateTeamMemberRole",
    "skill": "teams",
    "bytes": 2222,
    "estTokens": 556,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "team",
      "user",
      "email",
      "role"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "RemoveTeamMember",
    "skill": "teams",
    "bytes": 1910,
    "estTokens": 478,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "team",
      "user",
      "email"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "SuggestIssueProperties",
    "skill": "issues",
    "bytes": 2021,
    "estTokens": 505,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "field",
      "query",
      "scope",
      "limit",
      "skip"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateIssue",
    "skill": "issues",
    "bytes": 15894,
    "estTokens": 3974,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "assignee",
      "cycle",
      "delegate",
      "subscribers",
      "dueDate",
      "labels",
      "parent",
      "priority",
      "estimate",
      "project",
      "milestone",
      "releases",
      "state",
      "team",
      "slaBreachDate",
      "snoozedUntil",
      "issueRelations",
      "slaType",
      "sharedWith",
      "template",
      "description",
      "title",
      "links",
      "shouldSyncSlackThread",
      "shouldUnsyncSlackThread",
      "issue"
    ],
    "referencesRichTextSkill": true,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "BulkUpdateIssue",
    "skill": "issues",
    "bytes": 12739,
    "estTokens": 3185,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "assignee",
      "cycle",
      "delegate",
      "subscribers",
      "dueDate",
      "labels",
      "parent",
      "priority",
      "estimate",
      "project",
      "milestone",
      "releases",
      "state",
      "team",
      "slaBreachDate",
      "snoozedUntil",
      "issueRelations",
      "title",
      "issues"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "DeleteAttachment",
    "skill": "issues",
    "bytes": 898,
    "estTokens": 224,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "attachment"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "DeleteIssue",
    "skill": "issues",
    "bytes": 731,
    "estTokens": 183,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "issue"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "RestoreIssue",
    "skill": "issues",
    "bytes": 1156,
    "estTokens": 289,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "issue",
      "cascade"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateAttachmentFromUpload",
    "skill": "issues",
    "bytes": 1499,
    "estTokens": 375,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "issue",
      "assetUrl",
      "title",
      "subtitle"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "QueryIssueActivity",
    "skill": "issues",
    "bytes": 2502,
    "estTokens": 626,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "issues",
      "include",
      "limit",
      "skip",
      "dateRange"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateIssue",
    "skill": "issues",
    "bytes": 11635,
    "estTokens": 2909,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "title",
      "description",
      "template",
      "team",
      "assignee",
      "delegate",
      "subscribers",
      "sharedWith",
      "project",
      "milestone",
      "labels",
      "releases",
      "state",
      "priority",
      "estimate",
      "cycle",
      "customerRequest",
      "dueDate",
      "slaBreachDate",
      "slaType",
      "parent",
      "relationships",
      "links",
      "formFieldValues",
      "synced"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListIssueTemplates",
    "skill": "issue-templates",
    "bytes": 3131,
    "estTokens": 783,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "team",
      "includeAllTeamTemplates",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateIssueTemplate",
    "skill": "issue-templates",
    "bytes": 12159,
    "estTokens": 3040,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "name",
      "templateDescription",
      "icon",
      "team",
      "title",
      "description",
      "assignee",
      "labels",
      "priority",
      "estimate",
      "state",
      "project",
      "milestone",
      "children",
      "formFields"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateIssueTemplate",
    "skill": "issue-templates",
    "bytes": 18120,
    "estTokens": 4530,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "template",
      "name",
      "templateDescription",
      "icon",
      "team",
      "title",
      "description",
      "assignee",
      "labels",
      "priority",
      "estimate",
      "state",
      "project",
      "milestone",
      "children",
      "formFields"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListUsers",
    "skill": "users",
    "bytes": 3686,
    "estTokens": 922,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "query",
      "team",
      "orderBy",
      "limit",
      "skip",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "GetCurrentUser",
    "skill": "users",
    "bytes": 2610,
    "estTokens": 652,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "SearchEntities",
    "skill": "search-and-retrieve",
    "bytes": 6139,
    "estTokens": 1535,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "queries",
      "entityType",
      "includeArchived",
      "offset",
      "teamIds",
      "selectByType"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "RetrieveEntities",
    "skill": "search-and-retrieve",
    "bytes": 8154,
    "estTokens": 2038,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "entities",
      "selectByType"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DescribeEntityTypes",
    "skill": "search-and-retrieve",
    "bytes": 3133,
    "estTokens": 783,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "types"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CheckTriageResponsibility",
    "skill": "triage-responsibility",
    "bytes": 2233,
    "estTokens": 558,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "team",
      "includeConfiguration",
      "anchorDate",
      "timeRange"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "SearchDocumentation",
    "skill": "linear-documentation",
    "bytes": 1575,
    "estTokens": 394,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "query",
      "page",
      "pageSize"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ViewImage",
    "skill": "media",
    "bytes": 777,
    "estTokens": 194,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "assetUrl"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ExtractImages",
    "skill": "media",
    "bytes": 899,
    "estTokens": 225,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "markdown"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListCycles",
    "skill": "cycles",
    "bytes": 4637,
    "estTokens": 1159,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "team",
      "selector",
      "orderBy",
      "orderDirection",
      "limit",
      "skip",
      "archiveMode",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateCycle",
    "skill": "cycles",
    "bytes": 2034,
    "estTokens": 508,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "cycle",
      "name",
      "description",
      "links"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdatePullRequestReviewFinding",
    "skill": "code-review",
    "bytes": 1198,
    "estTokens": 300,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": true,
    "props": [
      "threadCommentId",
      "findingId",
      "rejected"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "RerunPullRequestReview",
    "skill": "code-review",
    "bytes": 1810,
    "estTokens": 452,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "pullRequest",
      "threadCommentId"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "ListDocumentTemplates",
    "skill": "document-templates",
    "bytes": 3264,
    "estTokens": 816,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "team",
      "includeAllTeamTemplates",
      "includeArchived",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateDocumentTemplate",
    "skill": "document-templates",
    "bytes": 3609,
    "estTokens": 902,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "name",
      "templateDescription",
      "team",
      "title",
      "content",
      "icon",
      "project"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateDocumentTemplate",
    "skill": "document-templates",
    "bytes": 5366,
    "estTokens": 1342,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "template",
      "name",
      "templateDescription",
      "team",
      "title",
      "content",
      "icon",
      "project"
    ],
    "referencesRichTextSkill": true,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteDocumentTemplate",
    "skill": "document-templates",
    "bytes": 845,
    "estTokens": 211,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "template"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "ListProjectTemplates",
    "skill": "project-templates",
    "bytes": 3260,
    "estTokens": 815,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "team",
      "includeAllTeamTemplates",
      "includeArchived",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateProjectTemplate",
    "skill": "project-templates",
    "bytes": 11234,
    "estTokens": 2808,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "name",
      "templateDescription",
      "icon",
      "team",
      "title",
      "summary",
      "content",
      "teams",
      "leadTeam",
      "status",
      "state",
      "priority",
      "lead",
      "members",
      "labels",
      "initiatives",
      "milestones",
      "initialIssues"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateProjectTemplate",
    "skill": "project-templates",
    "bytes": 13788,
    "estTokens": 3447,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "template",
      "name",
      "templateDescription",
      "icon",
      "team",
      "title",
      "summary",
      "content",
      "teams",
      "leadTeam",
      "status",
      "state",
      "priority",
      "lead",
      "members",
      "labels",
      "initiatives",
      "milestones",
      "initialIssues"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListInboxNotifications",
    "skill": "inbox-notifications",
    "bytes": 4322,
    "estTokens": 1080,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "cutoffAt",
      "isUnread",
      "categories",
      "actorId",
      "limit",
      "skip",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateInboxNotification",
    "skill": "inbox-notifications",
    "bytes": 1838,
    "estTokens": 460,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "notification",
      "isRead",
      "snoozedUntilAt",
      "isArchived"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "SetReminder",
    "skill": "reminders",
    "bytes": 2454,
    "estTokens": 614,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "entity",
      "remindAt",
      "comment"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "SuggestProjectProperties",
    "skill": "projects",
    "bytes": 1926,
    "estTokens": 482,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "field",
      "query",
      "scope",
      "limit",
      "skip"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateProject",
    "skill": "projects",
    "bytes": 9721,
    "estTokens": 2430,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "name",
      "content",
      "description",
      "initiative",
      "labels",
      "lead",
      "leadTeam",
      "links",
      "members",
      "icon",
      "priority",
      "startDate",
      "status",
      "targetDate",
      "teams",
      "createFromIssue",
      "template",
      "milestones",
      "projectRelations",
      "slackChannelName",
      "createSlackChannel"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateProjectSlackChannel",
    "skill": "projects",
    "bytes": 1026,
    "estTokens": 256,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "project",
      "slackChannelName"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateProject",
    "skill": "projects",
    "bytes": 10108,
    "estTokens": 2527,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "project",
      "content",
      "description",
      "initiative",
      "labels",
      "lead",
      "leadTeam",
      "links",
      "icon",
      "members",
      "name",
      "priority",
      "projectRelations",
      "startDate",
      "status",
      "targetDate",
      "teams"
    ],
    "referencesRichTextSkill": true,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteProject",
    "skill": "projects",
    "bytes": 744,
    "estTokens": 186,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "project"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "RestoreProject",
    "skill": "projects",
    "bytes": 774,
    "estTokens": 194,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "project"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateProjectMilestone",
    "skill": "projects",
    "bytes": 2312,
    "estTokens": 578,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "name",
      "description",
      "targetDate",
      "project"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateProjectMilestone",
    "skill": "projects",
    "bytes": 4024,
    "estTokens": 1006,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "projectMilestone",
      "name",
      "description",
      "targetDate",
      "position"
    ],
    "referencesRichTextSkill": true,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteProjectMilestone",
    "skill": "projects",
    "bytes": 830,
    "estTokens": 208,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "projectMilestone"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "QueryProjectActivity",
    "skill": "projects",
    "bytes": 2859,
    "estTokens": 715,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "projects",
      "include",
      "limit",
      "skip",
      "dateRange"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListProjects",
    "skill": "projects",
    "bytes": 5323,
    "estTokens": 1331,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "view",
      "filter",
      "limit",
      "skip",
      "archiveMode",
      "orderBy",
      "orderDirection",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "AggregateProjects",
    "skill": "projects",
    "bytes": 2841,
    "estTokens": 710,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "view",
      "filter",
      "archiveMode"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListProjectViews",
    "skill": "project-views",
    "bytes": 4465,
    "estTokens": 1116,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "parent",
      "shared",
      "limit",
      "skip",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateProjectView",
    "skill": "project-views",
    "bytes": 2532,
    "estTokens": 633,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "name",
      "description",
      "parent",
      "filter"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateProjectView",
    "skill": "project-views",
    "bytes": 2756,
    "estTokens": 689,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "id",
      "name",
      "description",
      "parent",
      "filter"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteProjectView",
    "skill": "project-views",
    "bytes": 529,
    "estTokens": 132,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "id"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "ListProjectUpdates",
    "skill": "project-updates",
    "bytes": 7052,
    "estTokens": 1763,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "parent",
      "filters",
      "includeArchived",
      "limit",
      "skip",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateProjectUpdate",
    "skill": "project-updates",
    "bytes": 3041,
    "estTokens": 760,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "projectId",
      "body",
      "health",
      "isDiffHidden"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "GetProjectUpdateDraft",
    "skill": "project-updates",
    "bytes": 791,
    "estTokens": 198,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "projectId"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpsertProjectUpdateDraft",
    "skill": "project-updates",
    "bytes": 2325,
    "estTokens": 581,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "projectId",
      "body",
      "health"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteProjectUpdateDraft",
    "skill": "project-updates",
    "bytes": 771,
    "estTokens": 193,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "draftId"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "UpdateProjectUpdate",
    "skill": "project-updates",
    "bytes": 2568,
    "estTokens": 642,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "id",
      "body",
      "health",
      "isDiffHidden"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteProjectUpdate",
    "skill": "project-updates",
    "bytes": 728,
    "estTokens": 182,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "id"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "ListReviewCriteria",
    "skill": "review-criteria",
    "bytes": 1007,
    "estTokens": 252,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "SaveReviewCriterion",
    "skill": "review-criteria",
    "bytes": 2706,
    "estTokens": 676,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "id",
      "name",
      "instructions",
      "enabled",
      "repositoryScope",
      "repositories"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteReviewCriterion",
    "skill": "review-criteria",
    "bytes": 874,
    "estTokens": 218,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": true,
    "props": [
      "id"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "GetRiskAssessment",
    "skill": "review-criteria",
    "bytes": 554,
    "estTokens": 138,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateRiskAssessment",
    "skill": "review-criteria",
    "bytes": 965,
    "estTokens": 241,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "enabled",
      "instructions"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListAutomations",
    "skill": "automations",
    "bytes": 3232,
    "estTokens": 808,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "type",
      "team",
      "owner",
      "enabled",
      "query",
      "chatChannel",
      "chatWorkspaceIntegrationId",
      "limit"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateAutomation",
    "skill": "automations",
    "bytes": 47397,
    "estTokens": 11849,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "name",
      "type",
      "team",
      "description",
      "enabled",
      "conditionPrompt",
      "releaseTrigger",
      "schedule",
      "trigger",
      "triggerTeams",
      "triggerSubTeams",
      "scopes",
      "capabilities",
      "connectors",
      "agentPrompt"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListAutomationRepositories",
    "skill": "automations",
    "bytes": 822,
    "estTokens": 206,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "query",
      "hostname"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateAutomation",
    "skill": "automations",
    "bytes": 1658,
    "estTokens": 414,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "automation",
      "enabled",
      "subscribers"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "EditAutomation",
    "skill": "automations",
    "bytes": 45448,
    "estTokens": 11362,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "automation",
      "title",
      "description",
      "scopes",
      "conditionPrompt",
      "trigger",
      "triggerTeams",
      "triggerSubTeams",
      "prompt",
      "capabilities",
      "connectors"
    ],
    "referencesRichTextSkill": true,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteAutomation",
    "skill": "automations",
    "bytes": 766,
    "estTokens": 192,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "automation"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "RunAutomation",
    "skill": "automations",
    "bytes": 1633,
    "estTokens": 408,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "automation",
      "target"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "PostComment",
    "skill": "comments",
    "bytes": 6025,
    "estTokens": 1506,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "body",
      "target"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "EditComment",
    "skill": "comments",
    "bytes": 2037,
    "estTokens": 509,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "comment",
      "body"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteComment",
    "skill": "comments",
    "bytes": 744,
    "estTokens": 186,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "comment"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "ResolveComment",
    "skill": "comments",
    "bytes": 1199,
    "estTokens": 300,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": true,
    "props": [
      "comment",
      "resolved"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListDocuments",
    "skill": "documents",
    "bytes": 5752,
    "estTokens": 1438,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "parent",
      "personal",
      "workspace",
      "filters",
      "archiveMode",
      "limit",
      "skip",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "SuggestDocumentProperties",
    "skill": "documents",
    "bytes": 2048,
    "estTokens": 512,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "field",
      "document",
      "query",
      "parent",
      "limit",
      "skip"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateDocument",
    "skill": "documents",
    "bytes": 6272,
    "estTokens": 1568,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "title",
      "content",
      "icon",
      "parent",
      "owner",
      "template",
      "parentDocument",
      "createdAt",
      "updatedAt",
      "personal",
      "workspace"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateDocument",
    "skill": "documents",
    "bytes": 7558,
    "estTokens": 1890,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "document",
      "title",
      "content",
      "icon",
      "parent",
      "owner",
      "subscribers",
      "parentDocument",
      "position",
      "personal",
      "workspace"
    ],
    "referencesRichTextSkill": true,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteDocument",
    "skill": "documents",
    "bytes": 759,
    "estTokens": 190,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "document"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "RestoreDocument",
    "skill": "documents",
    "bytes": 781,
    "estTokens": 195,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "document"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ShareDocument",
    "skill": "documents",
    "bytes": 4203,
    "estTokens": 1051,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "document",
      "addUsers",
      "removeUsers",
      "removeAllUsers",
      "role",
      "generalAccess",
      "workspaceAccess",
      "applyToSubDocuments"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "PinDocument",
    "skill": "documents",
    "bytes": 1070,
    "estTokens": 268,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "documents",
      "pinned"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListTeamResources",
    "skill": "team-resources",
    "bytes": 1460,
    "estTokens": 365,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "team"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateTeamResource",
    "skill": "team-resources",
    "bytes": 3228,
    "estTokens": 807,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "team",
      "resource"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateTeamResource",
    "skill": "team-resources",
    "bytes": 6366,
    "estTokens": 1592,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "resource"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteTeamResource",
    "skill": "team-resources",
    "bytes": 2153,
    "estTokens": 538,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "resources"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "ListWorkspaceResources",
    "skill": "workspace-resources",
    "bytes": 950,
    "estTokens": 238,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateWorkspaceResource",
    "skill": "workspace-resources",
    "bytes": 2722,
    "estTokens": 680,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "resource"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateWorkspaceResource",
    "skill": "workspace-resources",
    "bytes": 6107,
    "estTokens": 1527,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "resource"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteWorkspaceResource",
    "skill": "workspace-resources",
    "bytes": 1489,
    "estTokens": 372,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "resource"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "ListIssues",
    "skill": "issues",
    "bytes": 7374,
    "estTokens": 1844,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "view",
      "filter",
      "limit",
      "skip",
      "archiveMode",
      "orderBy",
      "orderDirection",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ListIssueViews",
    "skill": "issue-views",
    "bytes": 4318,
    "estTokens": 1080,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "parent",
      "shared",
      "limit",
      "skip",
      "select"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateIssueView",
    "skill": "issue-views",
    "bytes": 4806,
    "estTokens": 1202,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "name",
      "description",
      "icon",
      "parent",
      "filter",
      "displayOptions"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "UpdateIssueView",
    "skill": "issue-views",
    "bytes": 4894,
    "estTokens": 1224,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "id",
      "name",
      "description",
      "icon",
      "parent",
      "filter",
      "displayOptions"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "DeleteIssueView",
    "skill": "issue-views",
    "bytes": 520,
    "estTokens": 130,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "id"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": true
  },
  {
    "name": "SuggestIconProperties",
    "skill": "icons",
    "bytes": 1071,
    "estTokens": 268,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "field",
      "query",
      "limit",
      "skip"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ReadFile",
    "skill": "files",
    "bytes": 2734,
    "estTokens": 684,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "assetUrl",
      "range",
      "search"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  },
  {
    "name": "PrepareFileUpload",
    "skill": "files",
    "bytes": 1791,
    "estTokens": 448,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "filename",
      "contentType",
      "size",
      "issue"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "CreateFile",
    "skill": "files",
    "bytes": 1271,
    "estTokens": 318,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "name",
      "mimeType",
      "encoding",
      "content"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "SubmitToolFeedback",
    "skill": "tool-feedback",
    "bytes": 2529,
    "estTokens": 632,
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "props": [
      "kind",
      "title",
      "userGoal",
      "details",
      "tool",
      "error"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": true,
    "recommendedDestructiveHint": false
  },
  {
    "name": "ReadSkillGuide",
    "skill": "skill-guides",
    "bytes": 596,
    "estTokens": 149,
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "props": [
      "skill"
    ],
    "referencesRichTextSkill": false,
    "misclassifiedDestructive": false,
    "recommendedDestructiveHint": false
  }
];

export const LIVE_MCP_SKILLS: McpSkillGroup[] = [
  {
    "id": "automations",
    "description": "Create, edit, list, enable, and trigger Linear Automations (Loops).",
    "toolNames": [
      "ListAutomations",
      "CreateAutomation",
      "ListAutomationRepositories",
      "UpdateAutomation",
      "EditAutomation",
      "DeleteAutomation",
      "RunAutomation"
    ],
    "totalBytes": 100956,
    "estTokens": 25239,
    "requiresGuide": true
  },
  {
    "id": "issues",
    "description": "Create, update, bulk-update, list, restore, and inspect issues, attachments, and activity.",
    "toolNames": [
      "SuggestIssueProperties",
      "UpdateIssue",
      "BulkUpdateIssue",
      "DeleteAttachment",
      "DeleteIssue",
      "RestoreIssue",
      "CreateAttachmentFromUpload",
      "QueryIssueActivity",
      "CreateIssue",
      "ListIssues"
    ],
    "totalBytes": 56449,
    "estTokens": 14112,
    "requiresGuide": true
  },
  {
    "id": "projects",
    "description": "Manage projects, milestones, Slack channels, and project activity/aggregation.",
    "toolNames": [
      "SuggestProjectProperties",
      "CreateProject",
      "CreateProjectSlackChannel",
      "UpdateProject",
      "DeleteProject",
      "RestoreProject",
      "CreateProjectMilestone",
      "UpdateProjectMilestone",
      "DeleteProjectMilestone",
      "QueryProjectActivity",
      "ListProjects",
      "AggregateProjects"
    ],
    "totalBytes": 42488,
    "estTokens": 10622,
    "requiresGuide": true
  },
  {
    "id": "issue-templates",
    "description": "Manage reusable issue templates and form fields.",
    "toolNames": [
      "ListIssueTemplates",
      "CreateIssueTemplate",
      "UpdateIssueTemplate"
    ],
    "totalBytes": 33410,
    "estTokens": 8352,
    "requiresGuide": false
  },
  {
    "id": "documents",
    "description": "List, create, update (v4a patch or replace), share, pin, restore, and delete Linear Documents.",
    "toolNames": [
      "ListDocuments",
      "SuggestDocumentProperties",
      "CreateDocument",
      "UpdateDocument",
      "DeleteDocument",
      "RestoreDocument",
      "ShareDocument",
      "PinDocument"
    ],
    "totalBytes": 28443,
    "estTokens": 7111,
    "requiresGuide": true
  },
  {
    "id": "project-templates",
    "description": "Manage reusable project templates.",
    "toolNames": [
      "ListProjectTemplates",
      "CreateProjectTemplate",
      "UpdateProjectTemplate"
    ],
    "totalBytes": 28282,
    "estTokens": 7070,
    "requiresGuide": false
  },
  {
    "id": "teams",
    "description": "Manage teams and team memberships.",
    "toolNames": [
      "ListTeams",
      "ListTeamMembers",
      "CreateTeam",
      "UpdateTeam",
      "AddTeamMember",
      "BulkAddTeamMember",
      "UpdateTeamMemberRole",
      "RemoveTeamMember"
    ],
    "totalBytes": 19453,
    "estTokens": 4863,
    "requiresGuide": false
  },
  {
    "id": "search-and-retrieve",
    "description": "Find entities and IDs with SearchEntities, read fields with RetrieveEntities, and inspect filter operators with DescribeEntityTypes.",
    "toolNames": [
      "SearchEntities",
      "RetrieveEntities",
      "DescribeEntityTypes"
    ],
    "totalBytes": 17426,
    "estTokens": 4356,
    "requiresGuide": false
  },
  {
    "id": "project-updates",
    "description": "List, draft, publish, update, and delete project status updates.",
    "toolNames": [
      "ListProjectUpdates",
      "CreateProjectUpdate",
      "GetProjectUpdateDraft",
      "UpsertProjectUpdateDraft",
      "DeleteProjectUpdateDraft",
      "UpdateProjectUpdate",
      "DeleteProjectUpdate"
    ],
    "totalBytes": 17276,
    "estTokens": 4319,
    "requiresGuide": false
  },
  {
    "id": "issue-views",
    "description": "Create, update, list, and delete saved issue views.",
    "toolNames": [
      "ListIssueViews",
      "CreateIssueView",
      "UpdateIssueView",
      "DeleteIssueView"
    ],
    "totalBytes": 14538,
    "estTokens": 3634,
    "requiresGuide": true
  },
  {
    "id": "team-resources",
    "description": "Manage folders, pinned documents, and links on team homes.",
    "toolNames": [
      "ListTeamResources",
      "CreateTeamResource",
      "UpdateTeamResource",
      "DeleteTeamResource"
    ],
    "totalBytes": 13207,
    "estTokens": 3302,
    "requiresGuide": false
  },
  {
    "id": "document-templates",
    "description": "Manage reusable document templates.",
    "toolNames": [
      "ListDocumentTemplates",
      "CreateDocumentTemplate",
      "UpdateDocumentTemplate",
      "DeleteDocumentTemplate"
    ],
    "totalBytes": 13084,
    "estTokens": 3271,
    "requiresGuide": false
  },
  {
    "id": "project-labels",
    "description": "Manage project labels and label groups.",
    "toolNames": [
      "ListProjectLabels",
      "CreateProjectLabel",
      "UpdateProjectLabel",
      "DeleteProjectLabel",
      "MergeProjectLabels",
      "RetireProjectLabel",
      "RestoreProjectLabel"
    ],
    "totalBytes": 12230,
    "estTokens": 3058,
    "requiresGuide": false
  },
  {
    "id": "issue-labels",
    "description": "Create, update, merge, retire, restore, and delete issue labels.",
    "toolNames": [
      "ListIssueLabels",
      "CreateIssueLabel",
      "UpdateIssueLabel",
      "DeleteIssueLabel",
      "MergeIssueLabels",
      "RetireIssueLabel",
      "RestoreIssueLabel"
    ],
    "totalBytes": 12206,
    "estTokens": 3052,
    "requiresGuide": false
  },
  {
    "id": "workspace-ai-usage",
    "description": "Read workspace AI credit balances, spend, and billed sessions.",
    "toolNames": [
      "GetWorkspaceUsageCreditBalance",
      "GetWorkspaceUsageSpend",
      "ListWorkspaceUsageSessions"
    ],
    "totalBytes": 11988,
    "estTokens": 2997,
    "requiresGuide": false
  },
  {
    "id": "workspace-resources",
    "description": "Manage sections, pinned documents, and links on workspace home.",
    "toolNames": [
      "ListWorkspaceResources",
      "CreateWorkspaceResource",
      "UpdateWorkspaceResource",
      "DeleteWorkspaceResource"
    ],
    "totalBytes": 11268,
    "estTokens": 2817,
    "requiresGuide": false
  },
  {
    "id": "initiative-labels",
    "description": "Manage initiative labels.",
    "toolNames": [
      "ListInitiativeLabels",
      "CreateInitiativeLabel",
      "UpdateInitiativeLabel",
      "DeleteInitiativeLabel",
      "MergeInitiativeLabels",
      "RetireInitiativeLabel",
      "RestoreInitiativeLabel"
    ],
    "totalBytes": 10734,
    "estTokens": 2684,
    "requiresGuide": false
  },
  {
    "id": "manage-user-skills",
    "description": "Create, update, list, and delete reusable user skills (AiPrompt entities).",
    "toolNames": [
      "CreateUserSkill",
      "UpdateUserSkill",
      "DeleteUserSkill",
      "ListEligibleTeamsForSkillSharing",
      "ListUserSkills"
    ],
    "totalBytes": 10668,
    "estTokens": 2667,
    "requiresGuide": false
  },
  {
    "id": "project-views",
    "description": "Create, update, list, and delete saved project views.",
    "toolNames": [
      "ListProjectViews",
      "CreateProjectView",
      "UpdateProjectView",
      "DeleteProjectView"
    ],
    "totalBytes": 10282,
    "estTokens": 2570,
    "requiresGuide": true
  },
  {
    "id": "comments",
    "description": "Post, edit, resolve, and delete issue, PR, and inline anchored document comments.",
    "toolNames": [
      "PostComment",
      "EditComment",
      "DeleteComment",
      "ResolveComment"
    ],
    "totalBytes": 10005,
    "estTokens": 2501,
    "requiresGuide": false
  },
  {
    "id": "cycles",
    "description": "List and update team cycles.",
    "toolNames": [
      "ListCycles",
      "UpdateCycle"
    ],
    "totalBytes": 6671,
    "estTokens": 1668,
    "requiresGuide": false
  },
  {
    "id": "users",
    "description": "Look up workspace users and the current authenticated user.",
    "toolNames": [
      "ListUsers",
      "GetCurrentUser"
    ],
    "totalBytes": 6296,
    "estTokens": 1574,
    "requiresGuide": false
  },
  {
    "id": "inbox-notifications",
    "description": "List and update inbox notifications (read/snooze/archive).",
    "toolNames": [
      "ListInboxNotifications",
      "UpdateInboxNotification"
    ],
    "totalBytes": 6160,
    "estTokens": 1540,
    "requiresGuide": false
  },
  {
    "id": "review-criteria",
    "description": "Manage custom Linear Review criteria and risk assessment settings.",
    "toolNames": [
      "ListReviewCriteria",
      "SaveReviewCriterion",
      "DeleteReviewCriterion",
      "GetRiskAssessment",
      "UpdateRiskAssessment"
    ],
    "totalBytes": 6106,
    "estTokens": 1526,
    "requiresGuide": false
  },
  {
    "id": "files",
    "description": "Read, prepare uploads, and create files/attachments.",
    "toolNames": [
      "ReadFile",
      "PrepareFileUpload",
      "CreateFile"
    ],
    "totalBytes": 5796,
    "estTokens": 1449,
    "requiresGuide": false
  },
  {
    "id": "code-review",
    "description": "Update Linear Review findings and rerun pull request reviews.",
    "toolNames": [
      "UpdatePullRequestReviewFinding",
      "RerunPullRequestReview"
    ],
    "totalBytes": 3008,
    "estTokens": 752,
    "requiresGuide": false
  },
  {
    "id": "tool-feedback",
    "description": "Submit feedback on Linear MCP tools.",
    "toolNames": [
      "SubmitToolFeedback"
    ],
    "totalBytes": 2529,
    "estTokens": 632,
    "requiresGuide": false
  },
  {
    "id": "reminders",
    "description": "Set reminders on issues, documents, projects, or initiatives.",
    "toolNames": [
      "SetReminder"
    ],
    "totalBytes": 2454,
    "estTokens": 614,
    "requiresGuide": false
  },
  {
    "id": "triage-responsibility",
    "description": "Check team triage responsibility schedules.",
    "toolNames": [
      "CheckTriageResponsibility"
    ],
    "totalBytes": 2233,
    "estTokens": 558,
    "requiresGuide": false
  },
  {
    "id": "media",
    "description": "Inspect images and extract images from Markdown.",
    "toolNames": [
      "ViewImage",
      "ExtractImages"
    ],
    "totalBytes": 1676,
    "estTokens": 419,
    "requiresGuide": false
  },
  {
    "id": "linear-documentation",
    "description": "Search Linear product documentation.",
    "toolNames": [
      "SearchDocumentation"
    ],
    "totalBytes": 1575,
    "estTokens": 394,
    "requiresGuide": false
  },
  {
    "id": "icons",
    "description": "Suggest built-in Linear icons and predefined colors.",
    "toolNames": [
      "SuggestIconProperties"
    ],
    "totalBytes": 1071,
    "estTokens": 268,
    "requiresGuide": false
  },
  {
    "id": "skill-guides",
    "description": "Read on-demand skill guides (currently only entity-filtering & custom-views; missing rich-text-editing).",
    "toolNames": [
      "ReadSkillGuide"
    ],
    "totalBytes": 596,
    "estTokens": 149,
    "requiresGuide": false,
    "danglingReference": "ReadSkillGuide enum omits 'rich-text-editing' referenced by 7 tools"
  },
  {
    "id": "code-widgets",
    "description": "Build code widgets (charts/explainers) in Linear docs and issues. Instructions say 'Call GetCodeWidgetGuide before you write one.'",
    "toolNames": [],
    "totalBytes": 0,
    "estTokens": 0,
    "danglingReference": "initialize.instructions instructs calling GetCodeWidgetGuide, which is absent from tools/list"
  }
];

export const LIVE_CONTRACT_BUGS: McpContractBug[] = [
  {
    "id": "BUG-MCP-01",
    "severity": "high",
    "title": "Dangling 'rich-text-editing' skill guide breaks v4a patching across 7 core tools",
    "affectedSurface": "https://mcp.linear.app/mcp (linear-agent v0.1.0)",
    "observedLive": "UpdateDocument, UpdateIssue, UpdateProject, UpdateProjectMilestone, UpdateDocumentTemplate, UpdateUserSkill, and EditAutomation all instruct the caller: \"Follow the rich-text-editing skill's patch format and prefer this over replace for most edits.\" Calling ReadSkillGuide({ skill: \"rich-text-editing\" }) fails validation.",
    "expected": "ReadSkillGuide should expose 'rich-text-editing' (with canonical v4a hunk syntax, blank-line context rules, and extended Markdown markers) alongside 'entity-filtering' and 'custom-views'.",
    "reproPayload": "{\"jsonrpc\":\"2.0\",\"id\":3,\"method\":\"tools/call\",\"params\":{\"name\":\"ReadSkillGuide\",\"arguments\":{\"skill\":\"rich-text-editing\"}}}",
    "liveErrorOrResponse": "Input validation error: Invalid arguments for tool ReadSkillGuide: skill: Invalid option: expected one of \"entity-filtering\"|\"custom-views\"",
    "fixSummary": "Inject the canonical rich-text-editing guide on demand via Progressive Skill Router and normalize common v4a hunk mistakes (trailing @@, blank context lines) before forwarding."
  },
  {
    "id": "BUG-MCP-02",
    "severity": "high",
    "title": "Flat 138-tool catalog dumps 520,840 bytes (~130,210 tokens) upfront on tools/list",
    "affectedSurface": "https://mcp.linear.app/mcp & /mcp/readonly",
    "observedLive": "tools/list returns 138 full JSON schemas totaling 520,840 bytes (~130,210 tokens). CreateAutomation (47,397 B) + EditAutomation (45,448 B) alone consume ~23.2k tokens. Even /mcp/readonly returns 44 tools (133,807 B / ~33.5k tokens).",
    "expected": "Mirror Linear's own internal Agent architecture (progressive-disclosure System Skills, Aug 2026): expose a compact meta-router + core search/retrieve surface (~5k tokens) and mount skill tool groups on demand while preserving prefix-cache ordering.",
    "reproPayload": "{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"tools/list\",\"params\":{}}",
    "liveErrorOrResponse": "138 tools returned | 520,840 JSON bytes (~130,210 tokens) | Top 2 tools = 92,845 B (17.8% of entire catalog)",
    "fixSummary": "Progressive Skill Router loads only the 2\u20133 task-matched skills + 1 guide (~18\u201335 KB / ~4.5k\u20138.8k tokens), achieving 93%+ context reduction."
  },
  {
    "id": "BUG-MCP-03",
    "severity": "high",
    "title": "92 of 92 non-read MCP tools set destructiveHint: true (zero non-destructive writes; #1327)",
    "affectedSurface": "https://mcp.linear.app/mcp annotations",
    "observedLive": "Live census of all 138 tools: 46 readOnlyHint=true, 92 destructiveHint=true, 0 write tools with destructiveHint=false. Non-destructive create/utility tools (CreateIssue, CreateDocument, CreateIssueLabel, PrepareFileUpload, SubmitToolFeedback, etc.) all declare destructiveHint=true.",
    "expected": "Only irreversible/high-blast-radius actions (Delete*, Remove*, Merge*, Retire*, BulkUpdateIssue, RunAutomation) should carry destructiveHint=true; additive creates and single-entity edits should set destructiveHint=false.",
    "reproPayload": "Inspect annotations across tools/list for CreateIssue, CreateDocument, CreateFile, PrepareFileUpload, SubmitToolFeedback",
    "liveErrorOrResponse": "CreateIssue: { readOnlyHint: false, destructiveHint: true, idempotentHint: false } (repeated across 92/92 non-read tools)",
    "fixSummary": "Reclassify tool annotations deterministically in the proxy/server layer so MCP hosts can safely allow additive creates without constant destructive-action prompts."
  },
  {
    "id": "BUG-GQL-04",
    "severity": "high",
    "title": "Asymmetric GraphQL read/write serializer silently wipes table column widths (#1206)",
    "affectedSurface": "https://api.linear.app/graphql (Document.content & Issue.description vs Yjs contentState)",
    "observedLive": "GraphQL writes (issueUpdate / documentUpdate) DO parse <!-- linear:table-colwidths:180,240,300 --> into the Yjs CRDT, verified via MCP RetrieveEntities readback. However, GraphQL reads (document.content & issue.description) strip the directive. Any GraphQL/@linear/sdk read-modify-write silently wipes every dragged column width.",
    "expected": "GraphQL read serializers should either emit <!-- linear:table-colwidths:... --> symmetrically with MCP RetrieveEntities, or server-side Markdown->Yjs reconciliation should preserve existing cell colwidth attributes on matching tables.",
    "reproPayload": "1) Read issue.description via GraphQL (strips colwidths)\n2) Append '\\n\\nUpdated via GraphQL.' and call issueUpdate\n3) Read back via MCP RetrieveEntities",
    "liveErrorOrResponse": "Before: '<!-- linear:table-colwidths:180,240,300 -->\\n| Col A | Col B | Col C |...'\nAfter GraphQL append: '| Col A | Col B | Col C |...' (colwidths wiped from Yjs CRDT!)",
    "fixSummary": "CRDT-preserving reconciler matches existing table headers/structure in Yjs and preserves cell colwidth, heading UUIDs, and inline comment marks across Markdown edits."
  },
  {
    "id": "BUG-MCP-05",
    "severity": "medium",
    "title": "Dangling 'GetCodeWidgetGuide' instruction + RetrieveEntities 'content' vs 'body' mismatch",
    "affectedSurface": "initialize.instructions & RetrieveEntities response shape",
    "observedLive": "1) initialize.instructions tells agents 'Call GetCodeWidgetGuide before you write one', yet GetCodeWidgetGuide is absent from tools/list.\n2) Calling RetrieveEntities with selectByType: { Document: { content: true } } returns the document Markdown under key 'body', not 'content'.",
    "expected": "Every tool named in initialize.instructions must exist in tools/list, and RetrieveEntities response keys should match requested selectByType property names.",
    "reproPayload": "{\"name\":\"RetrieveEntities\",\"arguments\":{\"entities\":[{\"type\":\"Document\",\"id\":\"...\"}],\"selectByType\":{\"Document\":{\"content\":true}}}}",
    "liveErrorOrResponse": "structuredContent.entities[0] returns { id, type: 'Document', title, body: '## Sync Guarantees...', headings: [...] } \u2014 no 'content' key!",
    "fixSummary": "Strip unavailable tool instructions at initialize time and normalize RetrieveEntities Document payloads to expose consistent content/body fields."
  }
];
