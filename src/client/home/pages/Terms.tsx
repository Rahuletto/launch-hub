import { navigateTo } from '@devvit/web/client';

export const Terms = () => {
  return (
    <div className="max-w-3xl mx-auto px-4 py-3">
      <article className="max-w-none text-xs text-text-secondary">
        <h1 className="text-lg font-bold mb-1 text-text-primary">Terms of Use</h1>
        <p className="text-text-tertiary mb-4">
          <strong>App Version:</strong> v0.0 | <strong>Effective Date:</strong> January 1, 2026
        </p>

        <p className="mb-3">
          Welcome to Community-Launchpad application (the “App”). By installing, accessing, or using
          the App within Reddit, you agree to be bound by these Terms of Use (“Terms”). If you do
          not agree, please do not use the App.
        </p>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">
          1. Relationship to Reddit
        </h3>
        <p className="mb-2">
          The App is an independent application built on Reddit’s <strong>Devvit</strong> platform.
          Your use of the app is subject to:
        </p>
        <ul className="list-disc pl-6 mb-2 space-y-1">
          <li>
            <strong>Reddit’s Rules, User Agreement & Content Policy:</strong> You must abide by all
            global Reddit rules.
          </li>
          <li>
            <strong>Subreddit Rules:</strong> You must follow the specific rules of the subreddit
            where the App is installed.
          </li>
          <li>
            <strong>Devvit Terms:</strong> As an app built on Reddit’s developer platform, the App
            operates within the technical and legal constraints of Reddit, Inc.
          </li>
        </ul>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">
          2. Eligibility & Installation
        </h3>
        <ul className="list-disc pl-6 mb-2 space-y-1">
          <li>
            <strong>Subreddit Moderators:</strong> By installing the App, you represent that you
            have the authority to manage the subreddit and agree to provide a fair environment for
            users.
          </li>
          <li>
            <strong>App Admins:</strong> Moderators and those assiged to moderate the app in the
            subreddit (”Admins”) act as independent administrators of the app in that subreddit.
            They handle the moderation decisions of content within the app. The app in iteself not
            responsible for the moderation decisions made by these administrators.
          </li>
          <li>
            <strong>Users / Members:</strong> By posting or upvoting, you agree to engage in good
            faith and avoid manipulative behavior.
          </li>
        </ul>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">
          3. Intellectual Property & Copyright
        </h3>
        <ul className="list-disc pl-6 mb-2 space-y-1">
          <li>
            <strong>Your Content:</strong> You retain ownership of the intellectual property (IP)
            you post (images, descriptions, logos).
          </li>
          <li>
            <strong>License to Us:</strong> By launching something, you grant the App and the
            hosting subreddit a non-exclusive, royalty-free, worldwide license to display, store,
            and distribute your content for the purpose of operating the service.
          </li>
        </ul>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">
          4. Prohibited Conduct (The "No Spam" Rule)
        </h3>
        <p className="mb-2">
          To maintain the quality of the platform, the following are strictly prohibited:
        </p>
        <ul className="list-disc pl-6 mb-2 space-y-1">
          <li>
            <strong>Spamming:</strong> Posting the same item multiple times or using automated
            scripts to launch.
          </li>
          <li>
            <strong>Vote Manipulation:</strong> Using "sock-puppet" accounts, upvote-trading, or
            buying votes to artificially inflate a launch.
          </li>
          <li>
            <strong>Deceptive Content:</strong> Posting malicious links, malware, or fraudulent
            products or service.
          </li>
          <li>
            <strong>Low-Quality Launches:</strong> Items that lack a functional link, description,
            or clear value may be removed at moderator discretion.
          </li>
          <li>
            <strong>Scraping & Data Mining:</strong> You may not use any robot, spider, crawler, or
            other automated means to extract data, user information, or listings from the App for
            any purpose without our express written consent.
          </li>
        </ul>
        <p className="mb-2">
          The Admins and the app developer reserve the right to remove any content or disqualify any
          launch or prevent a user from engaging based on internal metrics and proprietary
          anti-manipulation logic without having to provide a specific reason.
        </p>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">
          5. Modification and Termination
        </h3>
        <ul className="list-disc pl-6 mb-2 space-y-1">
          <li>
            <strong>Moderator Rights:</strong> Subreddit moderators have the absolute right to
            remove any launch, comment, or user from the App for any reason, including violation of
            community standards.
          </li>
          <li>
            <strong>App Modification:</strong> We reserve the right to modify the App (or your
            access to it) at any time, especially if required by Reddit’s platform changes.
          </li>
        </ul>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">
          6. Disclaimers & Limitation of Liability
        </h3>
        <ul className="list-disc pl-6 mb-2 space-y-1">
          <li>
            <strong>"As-Is" Service:</strong> Launch-hub-app is provided "as-is." We do not
            guarantee that the App will be bug-free or that Reddit’s Devvit platform will remain
            accessible.
          </li>
          <li>
            <strong>No Endorsement:</strong> A item’s presence on the App does not constitute an
            endorsement by the App or Reddit. Users interact with launched item at their own risk.
            Votes are a measure of community sentiment only and do not constitute a verification,
            endorsement, or vetting of the item’s safety or legality.
          </li>
          <li>
            <strong>Liability:</strong> To the maximum extent permitted by law, the App and its
            developers shall not be liable for any indirect, incidental, or consequential damages
            arising from your use of the App.
          </li>
        </ul>
        <p className="mb-2">
          The App is a directory of external items. The App contains links to third-party websites.
          We do not monitor, endorse, or have any control over the content, privacy policies, or
          practices of any third-party sites. You access external links at your own risk.
        </p>

        <h3 className="text-sm font-semibold mt-4 mb-2 text-text-primary">7. Changes to Terms</h3>
        <p className="mb-2">
          We may update these Terms from time to time. Your continued use of the App after changes
          are posted constitutes your acceptance of the new Terms.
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
