import { ChangeEvent, FormEvent, useState, useEffect, useMemo } from 'react';
import { useNavigate } from '../context/RouterContext';
import { useUser, useCategories, useTags, useApp, useLaunchPeriod } from '../context/AppContext';
import { useProducts } from '../context/ProductContext';
import { useShowToast } from '../utils/toast';
import { DEFAULT_RULES, SubredditSettings } from '../../../shared/types/api';
import { HiChevronRight, HiChevronLeft, HiCheck } from 'react-icons/hi';
import { DevvitImagePicker } from '../components/DevvitImagePicker';
import { DevvitMultiImagePicker } from '../components/DevvitMultiimagePicker';
import { TagBadge } from '../components/Badges';
import { LaunchDatePicker } from '../components/LaunchDatePicker';

type SubmitProps = {
  editProductId?: string | undefined;
  onSuccess?: () => void;
};

export const Submit = ({ editProductId, onSuccess }: SubmitProps) => {
  const navigate = useNavigate();
  const user = useUser();
  const { data } = useApp();
  const { refresh } = useProducts();
  const showToast = useShowToast();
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
  const [customCategorySuggestions, setCustomCategorySuggestions] = useState<string[]>([]);
  const [customTagSuggestions, setCustomTagSuggestions] = useState<string[]>([]);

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
  // All users skip rules step when editing (they already accepted rules during initial submission)
  const skipRulesStep = isEdit;
  // For editing: step 0 = product info, step 1 = category
  // For new submission: step 0 = rules, step 1 = product info, step 2 = category, step 3 = schedule
  const totalSteps = includeScheduleStep ? 4 : 2;
  const lastStepIndex = totalSteps - 1;

  // Maps UI step to logical step (rules=0, product=1, category=2, schedule=3)
  const getLogicalStep = (uiStep: number): number => {
    if (skipRulesStep) {
      return uiStep + 1; // Skip rules, so UI step 0 -> logical step 1
    }
    return uiStep;
  };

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

  // Fetch custom categories/tags from existing products as suggestions
  useEffect(() => {
    const fetchCustomSuggestions = async () => {
      try {
        const res = await fetch('/api/products');
        if (res.ok) {
          const products = await res.json();
          const predefinedCategories = new Set(effectiveCategories.map((c) => c.toLowerCase()));
          const predefinedTags = new Set(effectiveTags.map((t) => t.toLowerCase()));

          // Extract unique custom genres
          const customGenres = new Set<string>();
          const customTags = new Set<string>();

          products.forEach((p: { genre?: string; tags?: string[] }) => {
            if (p.genre && !predefinedCategories.has(p.genre.toLowerCase())) {
              customGenres.add(p.genre);
            }
            p.tags?.forEach((tag: string) => {
              if (!predefinedTags.has(tag.toLowerCase())) {
                customTags.add(tag);
              }
            });
          });

          setCustomCategorySuggestions(Array.from(customGenres).slice(0, 10));
          setCustomTagSuggestions(Array.from(customTags).slice(0, 15));
        }
      } catch (err) {
        console.error('Error fetching custom suggestions:', err);
      }
    };
    void fetchCustomSuggestions();
  }, [effectiveCategories, effectiveTags]);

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
        console.error('Error fetching launch:', err);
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
    setFormData((prev) => {
      const isSelected = prev.tags.includes(tag);
      if (isSelected) {
        return { ...prev, tags: prev.tags.filter((t) => t !== tag) };
      }
      // Count total tags (selected + custom other tags)
      const otherTagsCount = prev.otherTags
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0).length;
      const totalTags = prev.tags.length + otherTagsCount;
      if (totalTags >= 5) {
        return prev; // Don't add if already at limit
      }
      return { ...prev, tags: [...prev.tags, tag] };
    });
  };

  const handleOtherTagsChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Limit Other Tags to 3 (separate from official tag limit)
    const maxOtherTags = 3;

    // Split by comma and process
    const parts = value.split(',');

    // Limit to max allowed other tags
    const limitedParts = parts.slice(0, Math.max(maxOtherTags, 1));

    // If we're at the limit and user tries to add a comma for a new tag, prevent it
    if (parts.length > maxOtherTags && maxOtherTags > 0) {
      // Check if the last part is empty (user just typed a comma)
      const lastPart = parts[parts.length - 1] ?? '';
      if (lastPart.trim() === '') {
        // User is trying to add another tag, limit to maxOtherTags
        const validatedParts = parts.slice(0, maxOtherTags).map((part) => part.slice(0, 25));
        setFormData((prev) => ({ ...prev, otherTags: validatedParts.join(',') }));
        return;
      }
    }

    // Limit each tag to 25 chars
    const validatedParts = limitedParts.map((part) => part.slice(0, 25));
    setFormData((prev) => ({ ...prev, otherTags: validatedParts.join(',') }));
  };

  const getTotalTagCount = () => {
    const officialCount = formData.tags.length;
    const otherCount = formData.otherTags
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0).length;
    return officialCount + otherCount;
  };

  const isTagLimitReached = getTotalTagCount() >= 5;

  const launchPeriod = useLaunchPeriod();
  const isWeeklyMode = launchPeriod === 'weekly';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('You must be logged in to submit a launch');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const allTags = [...formData.tags];
      if (formData.otherTags) {
        const otherTagsArray = formData.otherTags
          .split(',')
          .map((t) => t.trim().slice(0, 25))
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
        throw new Error(err.message || 'Failed to save launch');
      }

      await refresh();
      showToast(editProductId ? 'Changes Saved' : 'Launch Scheduled', 'success');
      if (onSuccess) {
        onSuccess();
      } else {
        navigate('/');
      }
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
          <div className="flex flex-col gap-4">
            <div>
              <h2 className="text-lg font-bold mb-2">Submission Rules</h2>
              <p className="text-sm text-text-secondary">
                Please read and accept the rules before submitting your launch.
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
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-bold">Launch Information</h2>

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
                placeholder="Launch name"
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
                placeholder="Brief tagline for your launch"
              />
            </div>

            <div>
              <label htmlFor="link" className="block text-sm font-semibold mb-2">
                Launch Link *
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
              recommendedSize="200 x 200px recommended"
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
                placeholder="Tell us more about your launch..."
              />
            </div>

            <DevvitMultiImagePicker
              value={formData.images}
              onChange={(urls) => setFormData((prev) => ({ ...prev, images: urls }))}
              label="Launch Images"
              maxImages={4}
              recommendedSize="1200 x 630px recommended"
            />
          </div>
        );

      case 2: // Category & Tags
        return (
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-bold">Category & Tags</h2>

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
              <div className="relative">
                <label htmlFor="otherGenre" className="block text-sm font-semibold mb-2">
                  Specify Category *
                </label>
                <input
                  type="text"
                  id="otherGenre"
                  name="otherGenre"
                  value={formData.otherGenre}
                  onChange={handleChange}
                  maxLength={25}
                  className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
                  placeholder="Enter category"
                  autoComplete="off"
                />
                {/* Autocomplete dropdown */}
                {formData.otherGenre.trim() && customCategorySuggestions.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-bg-elevated border border-border-primary rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {customCategorySuggestions
                      .filter((cat) =>
                        cat.toLowerCase().includes(formData.otherGenre.toLowerCase().trim())
                      )
                      .slice(0, 8)
                      .map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, otherGenre: cat }))}
                          className="w-full px-4 py-2 text-left text-sm hover:bg-accent/10 hover:text-accent cursor-pointer transition-colors border-b border-border-secondary last:border-0"
                        >
                          {cat}
                        </button>
                      ))}
                    {customCategorySuggestions.filter((cat) =>
                      cat.toLowerCase().includes(formData.otherGenre.toLowerCase().trim())
                    ).length === 0 && (
                      <div className="px-4 py-2 text-sm text-text-muted italic">
                        No matching categories
                      </div>
                    )}
                  </div>
                )}
                {/* Suggestions when input is empty */}
                {!formData.otherGenre.trim() && customCategorySuggestions.length > 0 && (
                  <div className="mt-2">
                    <p className="text-xs text-text-muted mb-1">Suggestions:</p>
                    <div className="flex flex-wrap gap-1">
                      {customCategorySuggestions.slice(0, 8).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, otherGenre: cat }))}
                          className="px-2 py-0.5 text-xs bg-bg-tertiary text-text-secondary rounded-full hover:bg-accent/10 hover:text-accent cursor-pointer transition-colors"
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold">Tags</label>
                <span
                  className={`text-xs ${
                    getTotalTagCount() >= 5 ? 'text-warning' : 'text-text-tertiary'
                  }`}
                >
                  {getTotalTagCount()}/5 tags
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {availableTags.map((tag) => {
                  const isSelected = formData.tags.includes(tag);
                  const isDisabled = !isSelected && isTagLimitReached;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleTagToggle(tag)}
                      disabled={isDisabled}
                      className={`px-2.5 py-1 rounded-full text-xs transition-colors ${
                        isSelected
                          ? 'bg-accent text-white cursor-pointer'
                          : isDisabled
                            ? 'bg-bg-tertiary text-text-muted cursor-not-allowed opacity-50'
                            : 'bg-bg-tertiary text-text-secondary hover:bg-bg-hover cursor-pointer'
                      }`}
                    >
                      {isSelected && <HiCheck className="inline w-4 h-4 mr-1" />}
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="otherTags" className="text-sm font-semibold">
                  Other Tags
                </label>
                <span className="text-xs text-text-tertiary">
                  {formData.otherTags.split(',').filter((t) => t.trim()).length}/3 tags
                </span>
              </div>
              <input
                type="text"
                id="otherTags"
                name="otherTags"
                value={formData.otherTags}
                onChange={handleOtherTagsChange}
                disabled={isTagLimitReached && formData.otherTags.trim() === ''}
                className={`w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary ${
                  isTagLimitReached && formData.otherTags.trim() === ''
                    ? 'opacity-50 cursor-not-allowed'
                    : ''
                }`}
                placeholder={isTagLimitReached ? 'Tag limit reached' : 'AI, Automation, No-code'}
              />
              {customTagSuggestions.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-text-muted mb-1">Suggestions:</p>
                  <div className="flex flex-wrap gap-1">
                    {customTagSuggestions.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        disabled={isTagLimitReached}
                        onClick={() => {
                          if (!isTagLimitReached) {
                            setFormData((prev) => ({
                              ...prev,
                              otherTags: prev.otherTags
                                ? `${prev.otherTags}, ${tag.slice(0, 25)}`
                                : tag.slice(0, 25),
                            }));
                          }
                        }}
                        className={`px-2 py-0.5 text-xs rounded-full transition-colors ${
                          isTagLimitReached
                            ? 'bg-bg-tertiary text-text-muted cursor-not-allowed opacity-50'
                            : 'bg-bg-tertiary text-text-secondary hover:bg-accent/10 hover:text-accent cursor-pointer'
                        }`}
                      >
                        {tag.length > 25 ? tag.slice(0, 22) + '...' : tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {formData.otherTags.trim() && (
                <div className="flex flex-col gap-1 mt-2">
                  <div className="flex flex-wrap gap-2">
                    {formData.otherTags
                      .split(',')
                      .map((t) => t.trim())
                      .filter((t) => t.length > 0)
                      .map((tag, index) => (
                        <TagBadge
                          key={index}
                          className={tag.length > 25 ? 'border border-error' : ''}
                        >
                          {tag.length > 25 ? tag.slice(0, 25) + '...' : tag}
                        </TagBadge>
                      ))}
                  </div>
                  {formData.otherTags.split(',').some((t) => t.trim().length > 25) && (
                    <p className="text-xs text-error">Tags over 25 characters will be truncated</p>
                  )}
                </div>
              )}
            </div>
          </div>
        );

      case 3: // Schedule Launch
        if (!includeScheduleStep) return null;
        return (
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-bold">Schedule Launch</h2>
            <p className="text-sm text-text-secondary">
              Choose when your launch will be visible to the community.
            </p>

            <LaunchDatePicker
              value={formData.launchDate ? new Date(formData.launchDate + 'T00:00:00') : null}
              onChange={(date) => {
                if (date) {
                  const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
                  setFormData((prev) => ({
                    ...prev,
                    launchDate: dateStr,
                    selectedWeek: isWeeklyMode ? dateStr : prev.selectedWeek,
                  }));
                } else {
                  setFormData((prev) => ({
                    ...prev,
                    launchDate: '',
                    selectedWeek: '',
                  }));
                }
              }}
              isWeekly={isWeeklyMode}
              minDate={new Date()}
              label={isWeeklyMode ? 'Select Week to Launch' : 'Select Launch Date'}
            />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col items-center min-h-screen px-4 sm:px-6 py-6 sm:py-8">
      <div className="w-full max-w-2xl">
        <h1 className="text-lg font-bold mb-2">
          {editProductId ? 'Edit Launch' : 'Submit a Launch'}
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
                className="flex items-center justify-center gap-2 py-2 px-6 border border-text-primary text-text-primary rounded-lg hover:bg-bg-hover cursor-pointer font-semibold text-sm sm:text-base order-2 sm:order-1"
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
                className="flex items-center justify-center gap-2 py-2 px-6 bg-text-primary text-text-inverse rounded-lg hover:bg-text-primary/90 cursor-pointer font-semibold disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base order-1 sm:order-3"
              >
                Continue
                <HiChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading || !canProceed()}
                className="flex items-center justify-center gap-2 py-2 px-6 bg-text-primary text-text-inverse rounded-lg hover:bg-text-primary/90 cursor-pointer font-semibold disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base order-1 sm:order-3"
              >
                {loading ? 'Submitting...' : editProductId ? 'Save Changes' : 'Submit Launch'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
