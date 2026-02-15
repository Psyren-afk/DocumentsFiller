import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSubmission } from '../hooks/useSubmission';
import { useTemplates } from '../hooks/useTemplates';
import { useGeneration } from '../hooks/useGeneration';
import type { GenerationProgress } from '../types/ipc';

function ProgressBar({ progress }: { progress: GenerationProgress }) {
  const stepLabel =
    progress.step === 'resolving' ? 'Resolving mappings...' :
    progress.step === 'filling' ? 'Filling template...' :
    progress.step === 'done' ? 'Complete' :
    progress.step === 'error' ? `Error: ${progress.error}` : '';

  const barColor =
    progress.step === 'done' ? 'bg-green-500' :
    progress.step === 'error' ? 'bg-red-500' :
    'bg-primary-500';

  return (
    <div className="flex items-center gap-3">
      <div className="flex-1">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-medium text-gray-700">{progress.templateName}</span>
          <span className="text-xs text-gray-400">{stepLabel}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${barColor}`}
            style={{ width: `${progress.percent}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export function ReviewGeneratePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { submission, loading } = useSubmission(id);
  const { templates } = useTemplates();
  const { progresses, generating, done, error, generateAll, downloadZip, openFolder } = useGeneration();

  if (loading || !submission) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  const data = submission.data;
  const enabledTemplates = templates.filter((t: any) => t.enabled);

  return (
    <div className="p-6 max-w-4xl">
      <div className="mb-6">
        <button
          onClick={() => navigate(`/submissions/${id}`)}
          className="text-sm text-gray-500 hover:text-gray-700 transition-colors mb-2"
        >
          &larr; Back to Wizard
        </button>
        <h2 className="text-2xl font-bold text-gray-800">Review & Generate</h2>
      </div>

      {/* Data Summary */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Submission Summary</h3>
        <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
          <div>
            <span className="text-gray-500">Applicant:</span>
            <span className="ml-2 font-medium">
              {data.applicant.lastName} {data.applicant.firstName}
            </span>
          </div>
          <div>
            <span className="text-gray-500">CNP:</span>
            <span className="ml-2 font-medium">{data.applicant.cnp}</span>
          </div>
          <div>
            <span className="text-gray-500">Company:</span>
            <span className="ml-2 font-medium">{data.company.name}</span>
          </div>
          <div>
            <span className="text-gray-500">Legal Form:</span>
            <span className="ml-2 font-medium">{data.company.legalForm || '-'}</span>
          </div>
          <div>
            <span className="text-gray-500">Main CAEN:</span>
            <span className="ml-2 font-medium">
              {data.caenActivities.main?.code
                ? `${data.caenActivities.main.code} - ${data.caenActivities.main.name || '-'}`
                : '-'}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Role:</span>
            <span className="ml-2 font-medium">{data.applicant.capacityRole || '-'}</span>
          </div>
          <div>
            <span className="text-gray-500">Signature Date:</span>
            <span className="ml-2 font-medium">{data.signatures.date || '-'}</span>
          </div>
          <div>
            <span className="text-gray-500">Status:</span>
            <span className="ml-2 font-medium">{submission.status}</span>
          </div>
        </div>
      </div>

      {/* Templates to Generate */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          Templates ({enabledTemplates.length})
        </h3>
        {enabledTemplates.length === 0 ? (
          <p className="text-sm text-gray-400">
            No templates registered. Go to Templates & Mapping to import templates.
          </p>
        ) : (
          <div className="space-y-3">
            {enabledTemplates.map((t: any) => {
              const progress = progresses[t.id];
              return (
                <div key={t.id} className="border border-gray-100 rounded-lg p-3">
                  {progress ? (
                    <ProgressBar progress={progress} />
                  ) : (
                    <div className="flex items-center gap-3">
                      <span className="text-lg">
                        {t.type === 'pdf' ? '📄' : '📝'}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-gray-700">{t.name}</p>
                        <p className="text-xs text-gray-400">{t.filename}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => generateAll(id!)}
          disabled={generating || enabledTemplates.length === 0}
          className="px-6 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {generating ? 'Generating...' : 'Generate All'}
        </button>

        {done && (
          <>
            <button
              onClick={() => downloadZip(id!)}
              className="px-6 py-2.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
            >
              Download ZIP
            </button>
            <button
              onClick={() => openFolder(id!)}
              className="px-4 py-2.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Open Folder
            </button>
          </>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
