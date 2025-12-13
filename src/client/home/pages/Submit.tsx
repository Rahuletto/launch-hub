import { ChangeEvent, FormEvent, useState, useEffect, useMemo } from 'react';
import { useNavigate } from '../context/RouterContext';
import { useUser, useCategories, useTags, useApp } from '../context/AppContext';
import { useProducts } from '../context/ProductContext';

import { DEFAULT_RULES, SubredditSettings } from '../../../shared/types/api';
import { HiCheck, HiChevronLeft, HiChevronRight } from 'react-icons/hi';
import { DevvitImagePicker } from '../components/DevvitImagePicker';
import { DevvitMultiImagePicker } from '../components/DevvitMultiimagePicker';
import { TagBadge } from '../components/Badges';

type SubmitProps = {
  editProductId?: string | undefined;
};

type WeekOption = {
  value: string;
  label: string;
  startDate: Date;
  endDate: Date;
};

const generateWeekOptions = (): WeekOption[] => {
  const weeks: WeekOption[] = [];
  const today = new Date();
  const startOfWeek = new Date(today);
  const day = startOfWeek.getDay();
  startOfWeek.setDate(startOfWeek.getDate() - day + (day === 0 ? -6 : 1));
  startOfWeek.setHours(0, 0, 0, 0);

  for (let i = 0; i < 12; i++) {
    const weekStart = new Date(startOfWeek);
    weekStart.setDate(weekStart.getDate() + i * 7);
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    const weekNum = getWeekNumber(weekStart);
    const startMonth = weekStart.toLocaleDateString('en-US', {
      month: 'short',
    });
    const endMonth = weekEnd.toLocaleDateString('en-US', { month: 'short' });

    const dateRange =
      startMonth === endMonth
        ? `${startMonth} ${weekStart.getDate()}-${weekEnd.getDate()}`
        : `${startMonth} ${weekStart.getDate()}-${endMonth} ${weekEnd.getDate()}`;

    const valueKey = `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, '0')}-${String(weekStart.getDate()).padStart(2, '0')}`;

    weeks.push({
      value: valueKey,
      label: `Week ${weekNum} (${dateRange})`,
      startDate: weekStart,
      endDate: weekEnd,
    });
  }

  return weeks;
};

const getWeekNumber = (date: Date): number => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
};

export const Submit = ({ editProductId }: SubmitProps) => {
  const navigate = useNavigate();
  const user = useUser();
  const { data } = useApp();
  const { refresh } = useProducts();
  const { effective: effectiveCategories } = useCategories();
  const { effective: effectiveTags } = useTags();

  const isMod = data?.isMod ?? false;
  const isAdmin = data?.isAdmin ?? false;
  const canManage = isMod || isAdmin;

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<SubredditSettings | null>(null);
  const [rulesAccepted, setRulesAccepted] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    genre: '',
    otherGenre: '',
    tags: [] as string[],
    otherTags: '',
    readme: '',
    link: '',
    logo: '',

    images: [] as string[],
    selectedWeek: '',
    launchDate: '',
  });

  const [initialData, setInitialData] = useState<typeof formData | null>(null);

  const isEdit = Boolean(editProductId);
  const includeScheduleStep = !isEdit;
  // Mods/admins skip rules step when editing
  const skipRulesStep = isEdit && canManage;
  // For mods editing: step 0 = product info, step 1 = category
  // For regular users editing: step 0 = rules, step 1 = product info, step 2 = category
  // For new submission: step 0 = rules, step 1 = product info, step 2 = category, step 3 = schedule
  const totalSteps = includeScheduleStep ? 4 : skipRulesStep ? 2 : 3;
  const lastStepIndex = totalSteps - 1;

  // Maps UI step to logical step (rules=0, product=1, category=2, schedule=3)
  const getLogicalStep = (uiStep: number): number => {
    if (skipRulesStep) {
      return uiStep + 1; // Skip rules, so UI step 0 -> logical step 1
    }
    return uiStep;
  };

  const weekOptions = useMemo(() => generateWeekOptions(), []);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch('/api/settings');
        if (res.ok) {
          const data = await res.json();
          setSettings(data);
        }
      } catch (err) {
        console.error('Error fetching settings:', err);
      }
    };
    void fetchSettings();
  }, []);

  useEffect(() => {
    if (!editProductId) return;

    const fetchProduct = async () => {
      try {
        const res = await fetch(`/api/products/${editProductId}`);
        if (res.ok) {
          const product = await res.json();
          const data = {
            title: product.title,
            description: product.description,
            genre: product.genre,
            otherGenre: '',
            tags: product.tags,
            otherTags: '',
            readme: product.readme,
            link: product.link,
            logo: product.logo,

            images: product.images || [],
            selectedWeek: '',
            launchDate: product.launchDate || '',
          };
          setFormData(data);
          setInitialData(data);

          // Mods/admins skip to form directly, regular users see rules first
          if (canManage) {
            setStep(0); // Step 0 is Product Information when skipRulesStep is true
            setRulesAccepted(true);
          } else {
            setStep(0); // Step 0 is rules for regular users
            setRulesAccepted(false);
          }
        }
      } catch (err) {
        console.error('Error fetching product:', err);
      }
    };
    void fetchProduct();
  }, [editProductId, canManage]);

  const effectiveRules = settings?.rules ?? DEFAULT_RULES;
  const categories =
    effectiveCategories.length > 0
      ? [...effectiveCategories, 'Other']
      : ['General', 'Productivity', 'Developer Tools', 'Design', 'AI/ML', 'SaaS', 'Other'];
  const availableTags =
    effectiveTags.length > 0
      ? effectiveTags
      : ['Free', 'Freemium', 'Paid', 'Open Source', 'Beta', 'New'];

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleTagToggle = (tag: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag) ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag],
    }));
  };

  const isWeeklyMode = settings?.launchPeriod === 'weekly';

  const handleWeekChange = (weekValue: string) => {
    const selectedWeek = weekOptions.find((w) => w.value === weekValue);
    if (selectedWeek) {
      // For weekly mode, set launchDate to the start of the week
      const startDate = selectedWeek.startDate;
      const launchDateValue = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`;
      setFormData((prev) => ({
        ...prev,
        selectedWeek: weekValue,
        launchDate: launchDateValue,
      }));
    }
  };

  // Get today's date in YYYY-MM-DD format for min date on date picker
  const getTodayString = () => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('You must be logged in to submit a product');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const allTags = [...formData.tags];
      if (formData.otherTags) {
        const otherTagsArray = formData.otherTags
          .split(',')
          .map((t) => t.trim())
          .filter((t) => t.length > 0);
        allTags.push(...otherTagsArray);
      }

      const genre =
        formData.genre === 'Other' && formData.otherGenre ? formData.otherGenre : formData.genre;

      const launchDateISO = includeScheduleStep
        ? formData.launchDate
          ? new Date(formData.launchDate + 'T00:00:00').toISOString()
          : new Date().toISOString()
        : undefined;

      const payload = {
        title: formData.title,
        description: formData.description,
        genre: genre || 'General',
        tags: allTags,
        readme: formData.readme,
        images: formData.images,
        link: formData.link,
        logo: formData.logo || '/default-icon.png',

        launchDate: launchDateISO,
      };

      const url = editProductId ? `/api/products/${editProductId}` : '/api/products';
      const method = editProductId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || 'Failed to save product');
      }

      await refresh();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const isDirty = useMemo(() => {
    if (!initialData) return true;
    return JSON.stringify(formData) !== JSON.stringify(initialData);
  }, [formData, initialData]);

  const LIMITS = {
    title: 20,
    description: 50,
    readme: 500,
  };

  const isValidUrl = (url: string): boolean => {
    if (!url.trim()) return false; // Required field, empty is invalid
    const urlPattern = /^https?:\/\/[\w-]+(\.[\w-]+)+(\/[\w-./?%&=]*)?$/i;
    return urlPattern.test(url);
  };

  const productLinkValid = isValidUrl(formData.link);

  const canProceed = () => {
    const logicalStep = getLogicalStep(step);
    let baseValid = false;
    switch (logicalStep) {
      case 0: // Rules
        baseValid = rulesAccepted;
        break;
      case 1: // Product Information
        baseValid = Boolean(
          formData.title.trim() &&
            formData.title.length <= LIMITS.title &&
            formData.description.trim() &&
            formData.description.length <= LIMITS.description &&
            formData.logo &&
            productLinkValid
        );
        break;
      case 2: // Category & Tags
        baseValid = Boolean(
          formData.genre.trim() && (formData.genre !== 'Other' || formData.otherGenre.trim())
        );
        break;
      case 3: // Schedule
        baseValid = includeScheduleStep ? Boolean(formData.launchDate) : false;
        break;
      default:
        baseValid = false;
    }

    if (isEdit && step === lastStepIndex) {
      return baseValid && isDirty;
    }

    return baseValid;
  };

  const renderStep = () => {
    const logicalStep = getLogicalStep(step);
    switch (logicalStep) {
      case 0: // Rules step (only for non-mod users)
        return (
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="text-xl font-bold mb-4">Submission Rules</h2>
              <p className="text-sm text-text-secondary mb-4">
                Please read and accept the rules before submitting your product.
              </p>
            </div>

            <div className="bg-bg-secondary rounded-lg p-4">
              <h3 className="font-semibold mb-3">Rules</h3>
              <ul className="space-y-2">
                {effectiveRules.map((rule, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-text-secondary">
                    <span className="text-accent font-medium">{index + 1}.</span>
                    {rule}
                  </li>
                ))}
              </ul>
            </div>

            <label className="flex items-center gap-3 p-4 border border-border-secondary rounded-lg cursor-pointer hover:bg-bg-hover transition-colors">
              <input
                type="checkbox"
                checked={rulesAccepted}
                onChange={(e) => setRulesAccepted(e.target.checked)}
                className="w-5 h-5 accent-accent cursor-pointer"
              />
              <span className="text-sm">I have read and accept the submission rules</span>
            </label>
          </div>
        );

      case 1: // Product Information
        return (
          <div className="flex flex-col gap-4">
            <h2 className="text-xl font-bold">Product Information</h2>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label htmlFor="title" className="block text-sm font-semibold">
                  Name *
                </label>
                <span
                  className={`text-xs ${formData.title.length > LIMITS.title ? 'text-error' : 'text-text-muted'}`}
                >
                  {formData.title.length}/{LIMITS.title}
                </span>
              </div>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                maxLength={LIMITS.title}
                required
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent ${
                  formData.title.length > LIMITS.title ? 'border-error' : 'border-border-primary'
                }`}
                placeholder="Product name"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label htmlFor="description" className="block text-sm font-semibold">
                  Tagline *
                </label>
                <span
                  className={`text-xs ${formData.description.length > LIMITS.description ? 'text-error' : 'text-text-muted'}`}
                >
                  {formData.description.length}/{LIMITS.description}
                </span>
              </div>
              <input
                type="text"
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                maxLength={LIMITS.description}
                required
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent ${
                  formData.description.length > LIMITS.description
                    ? 'border-error'
                    : 'border-border-primary'
                }`}
                placeholder="Brief tagline for your product"
              />
            </div>

            <div>
              <label htmlFor="link" className="block text-sm font-semibold mb-2">
                Product Link *
              </label>
              <input
                type="url"
                id="link"
                name="link"
                value={formData.link}
                onChange={handleChange}
                required
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent ${
                  formData.link && !productLinkValid ? 'border-error' : 'border-border-primary'
                }`}
                placeholder="https://example.com"
              />
              {formData.link && !productLinkValid && (
                <p className="text-xs text-error mt-1">
                  Please enter a valid URL starting with http:// or https://
                </p>
              )}
            </div>

            <DevvitImagePicker
              value={formData.logo}
              onChange={(url) => setFormData((prev) => ({ ...prev, logo: url }))}
              label="Logo *"
            />

            <div>
              <div className="flex justify-between items-center mb-2">
                <label htmlFor="readme" className="block text-sm font-semibold">
                  Description
                </label>
                <span
                  className={`text-xs ${formData.readme.length > LIMITS.readme ? 'text-error' : 'text-text-muted'}`}
                >
                  {formData.readme.length}/{LIMITS.readme}
                </span>
              </div>
              <textarea
                id="readme"
                name="readme"
                value={formData.readme}
                onChange={handleChange}
                maxLength={LIMITS.readme}
                rows={4}
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent ${
                  formData.readme.length > LIMITS.readme ? 'border-error' : 'border-border-primary'
                }`}
                placeholder="Tell us more about your product..."
              />
            </div>

            <DevvitMultiImagePicker
              value={formData.images}
              onChange={(urls) => setFormData((prev) => ({ ...prev, images: urls }))}
              label="Product Images"
              maxImages={4}
            />
          </div>
        );

      case 2: // Category & Tags
        return (
          <div className="flex flex-col gap-4">
            <h2 className="text-xl font-bold">Category & Tags</h2>

            <div>
              <label htmlFor="genre" className="block text-sm font-semibold mb-2">
                Category *
              </label>
              <select
                id="genre"
                name="genre"
                value={formData.genre}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer bg-bg-primary"
              >
                <option value="">Select a category</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'Other' && formData.genre === 'Other' && formData.otherGenre.trim()
                      ? `Other (${formData.otherGenre.trim()})`
                      : cat}
                  </option>
                ))}
              </select>
            </div>

            {formData.genre === 'Other' && (
              <div>
                <label htmlFor="otherGenre" className="block text-sm font-semibold mb-2">
                  Specify Category *
                </label>
                <input
                  type="text"
                  id="otherGenre"
                  name="otherGenre"
                  value={formData.otherGenre}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
                  placeholder="Enter category"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold mb-2">Tags</label>
              <div className="flex flex-wrap gap-2">
                {availableTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleTagToggle(tag)}
                    className={`px-3 py-1.5 rounded-full text-sm cursor-pointer transition-colors ${
                      formData.tags.includes(tag)
                        ? 'bg-accent text-white'
                        : 'bg-bg-tertiary text-text-secondary hover:bg-bg-hover'
                    }`}
                  >
                    {formData.tags.includes(tag) && <HiCheck className="inline w-4 h-4 mr-1" />}
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="otherTags" className="block text-sm font-semibold mb-2">
                Other Tags (comma-separated)
              </label>
              <input
                type="text"
                id="otherTags"
                name="otherTags"
                value={formData.otherTags}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
                placeholder="AI, Automation, No-code"
              />
              {formData.otherTags.trim() && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.otherTags
                    .split(',')
                    .map((t) => t.trim())
                    .filter((t) => t.length > 0)
                    .map((tag, index) => (
                      <TagBadge key={index}>{tag}</TagBadge>
                    ))}
                </div>
              )}
            </div>
          </div>
        );

      case 3: // Schedule Launch
        if (!includeScheduleStep) return null;
        return (
          <div className="flex flex-col gap-4">
            <h2 className="text-xl font-bold">Schedule Launch</h2>
            <p className="text-sm text-text-secondary">
              Choose when your product will be visible to the community.
            </p>

            {isWeeklyMode ? (
              /* Weekly mode: show week selection only */
              <div>
                <label htmlFor="selectedWeek" className="block text-sm font-semibold mb-2">
                  Select Week to Launch
                </label>
                <select
                  id="selectedWeek"
                  name="selectedWeek"
                  value={formData.selectedWeek}
                  onChange={(e) => handleWeekChange(e.target.value)}
                  className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer bg-bg-primary"
                >
                  <option value="">Select a week</option>
                  {weekOptions.map((week) => (
                    <option key={week.value} value={week.value}>
                      {week.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              /* Daily mode: show native date picker */
              <div>
                <label htmlFor="launchDate" className="block text-sm font-semibold mb-2">
                  Select Launch Date
                </label>
                <input
                  type="date"
                  id="launchDate"
                  name="launchDate"
                  value={formData.launchDate}
                  onChange={handleChange}
                  min={getTodayString()}
                  className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer bg-bg-primary"
                />
              </div>
            )}

            {formData.launchDate && (
              <div className="bg-accent/10 rounded-lg p-4">
                <p className="text-sm text-text-secondary">
                  <span className="font-semibold">Scheduled launch:</span>{' '}
                  {isWeeklyMode
                    ? `Week ${getWeekNumber(new Date(formData.launchDate + 'T00:00:00'))} (${new Date(
                        formData.launchDate + 'T00:00:00'
                      ).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })})`
                    : new Date(formData.launchDate + 'T00:00:00').toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                </p>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col items-center min-h-screen px-4 sm:px-6 py-6 sm:py-8">
      <div className="w-full max-w-2xl">
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">
          {editProductId ? 'Edit Product' : 'Submit a Product'}
        </h1>

        {/* Progress indicator */}
        <div className="flex items-center gap-1 sm:gap-2 mb-4 sm:mb-6">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={`h-1 sm:h-1.5 flex-1 rounded-full transition-colors ${
                i <= step ? 'bg-accent' : 'bg-bg-tertiary'
              }`}
            />
          ))}
        </div>

        {error && (
          <div className="mb-3 sm:mb-4 p-3 sm:p-4 bg-error/10 border border-error text-error rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {renderStep()}

          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mt-4 pt-4 border-t border-border-secondary">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-bg-tertiary text-text-primary rounded-lg hover:bg-bg-hover cursor-pointer font-semibold text-sm sm:text-base order-2 sm:order-1"
              >
                <HiChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                Back
              </button>
            )}

            <div className="flex-1 sm:order-2" />

            {step < totalSteps - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                disabled={!canProceed()}
                className="flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-accent text-white rounded-lg hover:bg-accent-hover cursor-pointer font-semibold disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base order-1 sm:order-3"
              >
                Continue
                <HiChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading || !canProceed()}
                className="flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-accent text-white rounded-full hover:bg-accent-hover cursor-pointer font-semibold disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base order-1 sm:order-3"
              >
                {loading ? 'Submitting...' : editProductId ? 'Save Changes' : 'Submit Product'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
