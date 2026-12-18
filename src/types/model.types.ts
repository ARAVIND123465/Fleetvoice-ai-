export type ModelCategory =
  | 'Shipment Delay Prediction'
  | 'Vehicle Maintenance Risk Assessment'
  | 'Warehouse Waiting Prediction'
  | 'Incident Volume Forecasting'
  | 'Shipment Demand Forecasting'
  | 'Voice Conversation Volume Forecasting';

export type ModelRegistryStatus =
  'Planned' | 'Training preview' | 'Evaluation preview' | 'Ready for review' | 'Not deployed';

export interface ModelEvaluation {
  statusLabel: 'Not Evaluated';
  note: string;
  classificationMetrics: {
    precision: 'Not Evaluated';
    recall: 'Not Evaluated';
    f1Score: 'Not Evaluated';
    rocAuc: 'Not Evaluated';
    confusionMatrixNote: string;
    calibrationNote: string;
  };
  regressionMetrics: {
    mae: 'Not Evaluated';
    rmse: 'Not Evaluated';
    errorDistributionNote: string;
  };
  forecastingMetrics: {
    mae: 'Not Evaluated';
    wape: 'Not Evaluated';
    horizonErrorNote: string;
  };
  illustrativeLayoutSamples: ReadonlyArray<{
    label: string;
    value: number;
    note: string;
  }>;
}

export interface ModelRegistryEntry {
  id: string;
  workspaceId: string;
  name: string;
  category: ModelCategory;
  objective: string;
  plannedAlgorithm: string;
  targetVariable: string;
  expectedInputFeatures: string[];
  trainingDatasetPlaceholder: string;
  version: string;
  status: ModelRegistryStatus;
  evaluationPlaceholderSummary: string;
  lastEvaluationPlaceholder: string;
  evaluation: ModelEvaluation;
}
