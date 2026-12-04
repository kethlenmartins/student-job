export type CatalogComponent = {
  id: string;
  name: string;
  family: string;
};

const families: Array<[string, string[]]> = [
  [
    "Primitives",
    [
      "Button",
      "Input",
      "Select",
      "Checkbox",
      "RadioGroup",
      "Switch",
      "Textarea",
      "DatePicker",
      "Slider",
      "ToggleGroup",
      "Badge",
      "Avatar",
      "Separator",
      "Tooltip",
      "IconButton",
      "StatusBadge",
    ],
  ],
  [
    "Navigation",
    [
      "PublicNavbar",
      "AppSidebar",
      "PageHeader",
      "Breadcrumb",
      "Tabs",
      "Pagination",
      "SectionNavigation",
      "WorkspaceSwitcher",
      "UserMenu",
      "Stepper",
    ],
  ],
  [
    "Data Display",
    [
      "MetricCard",
      "MetricComparison",
      "ChartCard",
      "HorizontalBarChart",
      "VerticalBarChart",
      "GroupedBarChart",
      "StackedBarChart",
      "TimeSeriesChart",
      "DivergingBarChart",
      "HeatmapChart",
      "BoxPlotChart",
      "HistogramChart",
      "ChoroplethChart",
      "SlopeChart",
      "DataTable",
      "ProgressIndicator",
    ],
  ],
  [
    "Filters",
    [
      "FilterBar",
      "FilterDrawer",
      "ActiveFilterChip",
      "EditionSelector",
      "VersionSelector",
      "MetricSelector",
      "UnitToggle",
      "TopNSelector",
      "DataContextBar",
    ],
  ],
  [
    "Research",
    [
      "HeroSection",
      "AreaCard",
      "InsightCard",
      "MethodologyNote",
      "ChapterHeader",
      "TopicCard",
      "GlossaryTerm",
      "ReportDownloadCard",
    ],
  ],
  [
    "Operations",
    [
      "AgentCard",
      "SlotGrid",
      "ResearchCard",
      "TaskCard",
      "PipelineStep",
      "PipelineGraph",
      "TaskAttemptTimeline",
      "LogViewer",
      "HeartbeatIndicator",
      "OperationalAlert",
      "ResourceUsageCard",
      "CollectionCoverageMatrix",
      "ExecutionSummary",
      "ResearchConfigSummary",
      "AgentRegistrationDialog",
    ],
  ],
  [
    "Governance",
    [
      "DatasetCard",
      "QualityCheck",
      "PublicationGate",
      "PublicationCard",
      "PublicationPreview",
      "DatasetLineage",
      "SchemaViewer",
      "ManifestViewer",
      "AuditEventRow",
      "ComparabilityIndicator",
      "ApprovalDialog",
    ],
  ],
  [
    "Feedback",
    [
      "LoadingState",
      "EmptyState",
      "ErrorState",
      "UnavailableState",
      "InsufficientSample",
      "ForbiddenState",
      "Alert",
      "Toast",
      "Dialog",
      "ConfirmDialog",
      "Drawer",
      "Popover",
      "ActionMenu",
      "ExportDialog",
      "RefreshIndicator",
    ],
  ],
];

let componentIndex = 0;
export const components: CatalogComponent[] = families.flatMap(([family, names]) =>
  names.map((name) => {
    componentIndex += 1;
    return { id: `CMP-${String(componentIndex).padStart(3, "0")}`, name, family };
  }),
);

export const visualizations = [
  ["VIZ-AREA-01", "Ranking de áreas", "HorizontalBarChart"],
  ["VIZ-AREA-02", "Área × nível", "StackedBarChart"],
  ["VIZ-SKL-01", "Ranking de skills", "HorizontalBarChart"],
  ["VIZ-SKL-02", "Skill × área", "HeatmapChart"],
  ["VIZ-SAL-01", "Salário por área", "BoxPlotChart"],
  ["VIZ-SAL-02", "Distribuição salarial", "HistogramChart"],
  ["VIZ-GEO-01", "Vagas por UF", "ChoroplethChart"],
  ["VIZ-AI-01", "IA por área", "GroupedBarChart"],
  ["VIZ-HIST-01", "Comparação de edições", "GroupedBarChart"],
  ["VIZ-HIST-02", "Variação", "DivergingBarChart"],
  ["VIZ-HIST-03", "Ranking histórico", "SlopeChart"],
  ["VIZ-OPS-01", "Throughput", "TimeSeriesChart"],
  ["VIZ-OPS-02", "Cobertura keyword × UF", "HeatmapChart"],
] as const;

export const templates = [
  ["TPL-001", "EditorialLanding", "V01"],
  ["TPL-002", "AnalyticalDashboard", "V02, V04–V08, A01, A03–A07"],
  ["TPL-003", "OperationalDashboard", "T01, T04"],
  ["TPL-004", "AreaCatalog", "V03"],
  ["TPL-005", "HistoricalComparison", "V09, A08"],
  ["TPL-006", "MethodologyPage", "V10"],
  ["TPL-007", "DataExplorer", "A02"],
  ["TPL-008", "EntityList", "A09, T02, T05, T07, T10, T13"],
  ["TPL-009", "EntityDetail", "T06, T08"],
  ["TPL-010", "FormWizard", "T03"],
  ["TPL-011", "PipelineMonitor", "T09"],
  ["TPL-012", "QualityReview", "T11"],
  ["TPL-013", "PublicationReview", "T12"],
  ["TPL-014", "SettingsLayout", "T14"],
] as const;

export const stageFamilies: Record<string, string[]> = {
  "02": ["Primitives", "Navigation"],
  "03": ["Data Display", "Filters"],
  "04": ["Research", "Operations", "Governance", "Feedback"],
};
