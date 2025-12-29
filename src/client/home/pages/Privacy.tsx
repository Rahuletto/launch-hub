import { navigateTo } from '@devvit/web/client';

export const Privacy = () => {
  return (
    <div className="max-w-3xl mx-auto px-4 py-3">
      <article className="max-w-none text-xs text-text-secondary">
        <h1 className="text-lg font-bold mb-1 text-text-primary">Privacy Policy</h1>
        <p className="text-text-tertiary mb-4">
          <strong>App Version:</strong> v0.0 | <strong>Effective Date:</strong> January 1, 2026
        </p>

        <p className="mb-3">
          This Privacy Policy describes how Community-Launchpad application ("we," "us," or "the
          App") handles data. By using the App, you agree to the collection and use of information
          as described below.
        </p>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">
          1. Information We Collect
        </h3>
        <p className="mb-2">
          Launchhub is designed to be privacy-minimal. We only collect the data necessary to provide
          a functional launching platform:
        </p>
        <ul className="list-disc pl-6 mb-2 space-y-1">
          <li>
            <strong>Reddit Usernames:</strong> We record your Reddit username when you launch an
            item or cast an vote.
          </li>
          <li>
            <strong>Launch Content:</strong> Any text, links, or images you include in a launch.
          </li>
          <li>
            <strong>Interaction Data:</strong> We track which users have upvoted which item to
            ensure a fair ranking system and prevent duplicate voting.
          </li>
        </ul>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">
          2. What We Do NOT Collect
        </h3>
        <ul className="list-disc pl-6 mb-2 space-y-1">
          <li>
            We do <strong>not</strong> collect your email address, real name, or physical address.
          </li>
          <li>
            We do <strong>not</strong> track your location or IP address (this is handled by
            Reddit).
          </li>
          <li>
            We do <strong>not</strong> use cookies or third-party tracking pixels.
          </li>
        </ul>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">
          3. How We Use Your Data
        </h3>
        <p className="mb-2">The data we collect is used strictly for the following:</p>
        <ul className="list-disc pl-6 mb-2 space-y-1">
          <li>
            <strong>Service Operations:</strong> To display your launches and calculate rankings
            based on community upvotes.
          </li>
          <li>
            <strong>Integrity:</strong> To monitor for spam and vote manipulation.
          </li>
          <li>
            <strong>Future Development:</strong> While we currently do not export or "take data out"
            of the Devvit environment, we reserve the right to use aggregated, non-identifiable data
            in the future to improve the service or move to a standalone platform.
          </li>
        </ul>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">
          4. Data Sharing & Disclosure
        </h3>
        <ul className="list-disc pl-6 mb-2 space-y-1">
          <li>
            <strong>Public Visibility:</strong> Because the app is a public directory, your username
            and the items you launch are visible to all Reddit users.
          </li>
          <li>
            <strong>No Third-Party Sales:</strong> We do not sell your data to advertisers or third
            parties.
          </li>
          <li>
            <strong>Reddit Platform:</strong> Since the App runs on Reddit's Devvit platform,
            Reddit, Inc. has access to the data processed by the App as part of their
            infrastructure. Please refer to{' '}
            <button
              onClick={() => navigateTo('https://www.reddit.com/policies/privacy-policy')}
              className="text-accent hover:underline cursor-pointer"
            >
              Reddit's Privacy Policy
            </button>
            .
          </li>
        </ul>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">
          5. Data Storage & Retention
        </h3>
        <p className="mb-2">
          Your data is stored within the Reddit Devvit infrastructure. We retain your launch history
          and vote data for as long as the App is active on a subreddit or until you choose to
          delete your post.
        </p>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">6. Your Rights</h3>
        <p className="mb-2">As a Reddit user, you have the right to:</p>
        <ul className="list-disc pl-6 mb-2 space-y-1">
          <li>
            <strong>Delete Content:</strong> You can remove your launches at any time.
          </li>
          <li>
            <strong>Stop Using the App:</strong> You may cease interacting with the App at any time.
          </li>
        </ul>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">
          7. Changes to This Policy
        </h3>
        <p className="mb-2">
          We may update this policy to reflect changes in our practices or the Reddit platform. If
          we make significant changes to how we handle your data, we will provide notice via the App
          or a pinned post in our community.
        </p>

        <p className="mt-6 font-semibold text-text-primary">Contact:</p>
        <p className="mb-2">
          If you have any questions about this policy, You can contact us by email:{' '}
          <button
            onClick={() => navigateTo('mailto:hi@cebe.fyi')}
            className="text-accent hover:underline cursor-pointer"
          >
            hi@cebe.fyi
          </button>
        </p>
      </article>
    </div>
  );
};
