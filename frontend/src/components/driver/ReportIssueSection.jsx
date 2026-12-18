import { useState } from 'react';
import { AlertCircle, CheckCircle2, ClipboardList, Flag, Send } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

const STATUS_BADGE_COLOR = {
  OPEN: 'rose',
  IN_REVIEW: 'amber',
  RESOLVED: 'emerald',
  DISMISSED: 'slate',
};

export default function ReportIssueSection({
  spots = [],
  reports = [],
  onSubmitReport,
}) {
  const { t } = useLanguage();

  const reportCategories = [
    { value: 'INCORRECT_AVAILABILITY', label: t('catIncorrectAvailability') },
    { value: 'BLOCKED_ENTRANCE', label: t('catBlockedEntrance') },
    { value: 'UNAUTHORIZED_PARKING', label: t('catUnauthorizedParking') },
    { value: 'INCORRECT_INFORMATION', label: t('catIncorrectInformation') },
    { value: 'OTHER', label: t('catOther') },
  ];

  const [parkingLocationId, setParkingLocationId] = useState(spots[0]?.id || '');
  const [category, setCategory] = useState('INCORRECT_AVAILABILITY');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState('');

  const selectedLocationId =
    spots.some((s) => s.id === parkingLocationId) ? parkingLocationId : spots[0]?.id || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmittedNotice('');

    if (description.trim().length < 8) {
      setError('Please write at least 8 characters describing the issue.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await onSubmitReport({
        parkingLocationId: selectedLocationId || null,
        category,
        description: description.trim(),
      });
      setSubmittedNotice(
        `Report submitted (${created.issueType}). Status: ${created.status}.`
      );
      setDescription('');
    } catch (err) {
      setError(err.message || 'Unable to submit report right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="report-issue" className="grid gap-6 lg:grid-cols-12">
      {/* Submit a Report */}
      <Card variant="elevated" padding="md" className="lg:col-span-6">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <Flag className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('reportTitle')}</h2>
            <p className="text-xs text-slate-600">{t('reportSubtitle')}</p>
          </div>
        </div>

        {submittedNotice && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{submittedNotice}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="issue-spot" className="block text-xs font-semibold text-slate-700">
              {t('reportLocationLabel')}
            </label>
            <select
              id="issue-spot"
              value={selectedLocationId}
              onChange={(e) => setParkingLocationId(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
            >
              {spots.map((spot) => (
                <option key={spot.id} value={spot.id}>
                  {spot.name} ({spot.area})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="issue-type" className="block text-xs font-semibold text-slate-700">
              {t('reportCategoryLabel')}
            </label>
            <select
              id="issue-type"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
            >
              {reportCategories.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="issue-details" className="block text-xs font-semibold text-slate-700">
              {t('reportDescriptionLabel')}
            </label>
            <textarea
              id="issue-details"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('reportDescriptionPlaceholder')}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <Button type="submit" variant="primary" size="md" fullWidth leftIcon={Send} disabled={submitting}>
            {submitting ? t('reportSubmitting') : t('reportSubmitBtn')}
          </Button>
        </form>
      </Card>

      {/* Track Submitted Reports */}
      <Card variant="default" padding="md" className="lg:col-span-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{t('myReportsTitle')}</h2>
              <p className="text-xs text-slate-500">Live status &amp; admin resolution notes</p>
            </div>
          </div>
          <Badge color="slate">{reports.length}</Badge>
        </div>

        <div className="mt-4 max-h-96 space-y-3 overflow-y-auto">
          {reports.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              {t('noReports')}
            </p>
          ) : (
            reports.map((report) => (
              <div
                key={report.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge color={STATUS_BADGE_COLOR[report.status] || 'slate'}>
                    {report.status}
                  </Badge>
                  <span className="text-slate-500">
                    {new Date(report.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="mt-2 text-sm font-bold text-slate-900">{report.issueType}</p>
                {report.parkingLocation?.name && (
                  <p className="text-slate-600">{report.parkingLocation.name}</p>
                )}
                <p className="mt-1 text-slate-700">{report.description}</p>
                {report.adminNotes && (
                  <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-emerald-900">
                    <strong>Admin Note:</strong> {report.adminNotes}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </Card>
    </section>
  );
}
