import { HiChevronUp, HiChevronDown } from 'react-icons/hi';
import { Icon } from '../../components/Icons';

type RulesTabProps = {
  rules: string[];
  setRules: (rules: string[]) => void;
  newItem: string;
  setNewItem: (value: string) => void;
  saving: boolean;
  onSave: () => void;
  onRemove: (index: number) => void;
};

export const RulesTab = ({
  rules,
  setRules,
  newItem,
  setNewItem,
  saving,
  onSave,
  onRemove,
}: RulesTabProps) => {
  const handleAddItem = () => {
    if (!newItem.trim()) return;
    setRules([...rules, newItem.trim()]);
    setNewItem('');
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const newRules = [...rules];
    [newRules[index - 1], newRules[index]] = [newRules[index]!, newRules[index - 1]!];
    setRules(newRules);
  };

  const handleMoveDown = (index: number) => {
    if (index === rules.length - 1) return;
    const newRules = [...rules];
    [newRules[index], newRules[index + 1]] = [newRules[index + 1]!, newRules[index]!];
    setRules(newRules);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">Submission Rules</h2>
          <p className="text-sm text-text-tertiary">
            Users are required to read and acknowledge these rules to ensure compliance before
            submitting their launch.
          </p>
        </div>
        <button
          onClick={onSave}
          disabled={saving}
          className="px-4 py-2 whitespace-nowrap bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover font-medium disabled:opacity-50 text-sm"
        >
          {saving ? 'Saving...' : 'Save Rules'}
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {rules.map((rule, index) => (
          <div key={index} className="flex items-center gap-3 p-3 bg-bg-secondary rounded-lg">
            <span className="text-sm text-accent font-medium">{index + 1}.</span>
            <span className="flex-1 text-sm">{rule}</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => handleMoveUp(index)}
                disabled={index === 0}
                className="p-1 hover:bg-bg-hover rounded cursor-pointer text-text-muted hover:text-text-secondary disabled:opacity-30 disabled:cursor-not-allowed"
                title="Move up"
              >
                <HiChevronUp className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleMoveDown(index)}
                disabled={index === rules.length - 1}
                className="p-1 hover:bg-bg-hover rounded cursor-pointer text-text-muted hover:text-text-secondary disabled:opacity-30 disabled:cursor-not-allowed"
                title="Move down"
              >
                <HiChevronDown className="w-4 h-4" />
              </button>
              <button
                onClick={() => onRemove(index)}
                className="p-1 hover:bg-error/10 rounded cursor-pointer text-text-muted hover:text-error"
                title="Delete rule"
              >
                <Icon name="clear" variant="fill" className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddItem()}
          className="flex-1 px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
          placeholder="Add a new rule..."
        />
        <button
          onClick={handleAddItem}
          className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover"
        >
          <Icon name="add" variant="fill" className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
