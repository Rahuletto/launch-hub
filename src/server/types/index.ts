export type UIResponse = {
  showForm?: {
    name: string;
    form: {
      title?: string;
      description?: string;
      fields: Array<{
        type: 'string' | 'select' | 'paragraph' | 'number' | 'boolean';
        name: string;
        label: string;
        helpText?: string;
        required?: boolean;
        defaultValue?: string | string[] | number | boolean;
        options?: Array<{ label: string; value: string }>;
      }>;
      acceptLabel?: string;
      cancelLabel?: string;
    };
    data?: Record<string, unknown>;
  };
  showToast?: string;
  navigateTo?: string;
};
