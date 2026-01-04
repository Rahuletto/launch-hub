import { useState } from 'react';
import { Icon } from '../../components/Icons';
import { ConfirmDialog } from '../../components/ConfirmDialog';

type AdminsTabProps = {
  admins: string[];
  installer: string | null | undefined;
  newUsername: string;
  setNewUsername: (value: string) => void;
  adding: boolean;
  onAdd: () => void;
  onRemove: (username: string) => void;
};

export const AdminsTab = ({
  admins,
  installer,
  newUsername,
  setNewUsername,
  adding,
  onAdd,
  onRemove,
}: AdminsTabProps) => {
  const [adminToRemove, setAdminToRemove] = useState<string | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const handleConfirmRemove = async () => {
    if (!adminToRemove) return;
    setIsRemoving(true);
    try {
      await onRemove(adminToRemove);
    } finally {
      setIsRemoving(false);
      setAdminToRemove(null);
    }
  };

  const isInstaller = (admin: string) => installer?.toLowerCase() === admin.toLowerCase();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Manage Admins</h2>
        <p className="text-sm text-text-tertiary">
          Admins can manage launches, listings and report. Admins don't need to be the moderator of
          the subreddit.
        </p>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newUsername}
          onChange={(e) => setNewUsername(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onAdd()}
          className="flex-1 px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
          placeholder="Enter Reddit username (eg: u/username)"
        />
        <button
          onClick={onAdd}
          disabled={adding || !newUsername.trim()}
          className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover disabled:opacity-50"
        >
          {adding ? '...' : <Icon name="add" variant="fill" className="w-5 h-5" />}
        </button>
      </div>

      {admins.length > 0 ? (
        <div className="flex flex-col gap-2">
          {admins.map((admin) => (
            <div
              key={admin}
              className="flex items-center justify-between p-3 bg-bg-secondary rounded-lg"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">u/{admin}</span>
                {isInstaller(admin) && (
                  <span className="inline-flex items-center px-2 py-0.5 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                    Installer
                  </span>
                )}
              </div>
              <button
                onClick={() => setAdminToRemove(admin)}
                disabled={isInstaller(admin)}
                className={`p-2 rounded-lg cursor-pointer ${
                  isInstaller(admin)
                    ? 'opacity-30 cursor-not-allowed'
                    : 'hover:bg-error/10 text-text-muted hover:text-error'
                }`}
                title={isInstaller(admin) ? 'Cannot remove the installer' : 'Remove admin'}
              >
                <Icon name="delete" variant="fill" className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-text-tertiary text-center py-4">No admins added yet</p>
      )}

      <ConfirmDialog
        isOpen={adminToRemove !== null}
        onClose={() => setAdminToRemove(null)}
        onConfirm={handleConfirmRemove}
        title="Remove Admin"
        message={
          <p>
            Are you sure you want to remove <strong>u/{adminToRemove}</strong> as an admin? They
            will no longer be able to manage product listings.
          </p>
        }
        confirmText="Remove Admin"
        variant="danger"
        loading={isRemoving}
      />
    </div>
  );
};
