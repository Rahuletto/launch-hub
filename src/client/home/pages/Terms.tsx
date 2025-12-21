import { useGoBack } from '../context/RouterContext';
import { HiArrowLeft } from 'react-icons/hi';

export const Terms = () => {
  const { goBack, canGoBack } = useGoBack();

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <button
        onClick={() => (canGoBack ? goBack() : (window.location.hash = '/'))}
        className="flex items-center gap-2 text-text-secondary hover:text-text-primary mb-6 cursor-pointer"
      >
        <HiArrowLeft className="w-4 h-4" />
        Back
      </button>

      <article className="prose prose-sm max-w-none">
        <h1 className="text-2xl font-bold mb-2">Launch-hub-app Terms of Use</h1>
        <p className="text-text-secondary mb-6">
          <strong>Effective Date:</strong> January 1, 2026
        </p>

        <p className="mb-6">
          Welcome to Launch-hub-app. By installing, accessing, or using the Launch-hub-app
          application (the "App") within Reddit, you agree to be bound by these Terms of Use
          ("Terms"). If you do not agree, please do not use the App.
        </p>

        <h3 className="text-lg font-semibold mt-6 mb-3">1. Relationship to Reddit</h3>
        <p className="mb-4">
          Launch-hub-app is an independent application built on Reddit's <strong>Devvit</strong>{' '}
          platform. Your use of Launch-hub-app is subject to:
        </p>
        <ul className="list-disc pl-6 mb-4 space-y-1">
          <li>
            <strong>Reddit's Rules, User Agreement & Content Policy:</strong> You must abide by all
            global Reddit rules.
          </li>
          <li>
            <strong>Subreddit Rules:</strong> You must follow the specific rules of the subreddit
            where Launch-hub-app is installed.
          </li>
          <li>
            <strong>Devvit Terms:</strong> As an app built on Reddit's developer platform,
            Launch-hub-app operates within the technical and legal constraints of Reddit, Inc.
          </li>
        </ul>

        <h3 className="text-lg font-semibold mt-6 mb-3">2. Eligibility & Installation</h3>
        <ul className="list-disc pl-6 mb-4 space-y-1">
          <li>
            <strong>Moderators:</strong> By installing Launch-hub-app, you represent that you have
            the authority to manage the subreddit and agree to provide a fair environment for users.
            Moderators and those assigned to moderate Launch-hub-app ("Admins") in the subreddit act
            as independent administrators and that Launch-hub-app is not responsible for the
            moderation decisions made by individual subreddit teams.
          </li>
          <li>
            <strong>Users:</strong> By posting or upvoting, you agree to engage in good faith and
            avoid manipulative behavior.
          </li>
        </ul>

        <h3 className="text-lg font-semibold mt-6 mb-3">3. Intellectual Property & Copyright</h3>
        <ul className="list-disc pl-6 mb-4 space-y-1">
          <li>
            <strong>Your Content:</strong> You retain ownership of the intellectual property (IP)
            you post (images, descriptions, logos).
          </li>
          <li>
            <strong>License to Us:</strong> By launching a product, you grant Launch-hub-app and the
            hosting subreddit a non-exclusive, royalty-free, worldwide license to display, store,
            and distribute your content for the purpose of operating the service.
          </li>
        </ul>

        <h3 className="text-lg font-semibold mt-6 mb-3">
          4. Prohibited Conduct (The "No Spam" Rule)
        </h3>
        <p className="mb-4">
          To maintain the quality of the platform, the following are strictly prohibited:
        </p>
        <ul className="list-disc pl-6 mb-4 space-y-1">
          <li>
            <strong>Spamming:</strong> Posting the same product multiple times or using automated
            scripts to launch products.
          </li>
          <li>
            <strong>Vote Manipulation:</strong> Using "sock-puppet" accounts, upvote-trading, or
            buying votes to artificially inflate a launch.
          </li>
          <li>
            <strong>Deceptive Content:</strong> Posting malicious links, malware, or fraudulent
            products.
          </li>
          <li>
            <strong>Low-Quality Launches:</strong> Products that lack a functional link,
            description, or clear value may be removed at moderator discretion.
          </li>
          <li>
            <strong>Scraping & Data Mining:</strong> You may not use any robot, spider, crawler, or
            other automated means to extract data, user information, or product listings from
            Launch-hub-app for any purpose without our express written consent.
          </li>
        </ul>
        <p className="mb-4">
          We reserve the right to remove any content or disqualify any launch or prevent a user from
          engaging based on internal metrics and proprietary anti-manipulation logic without having
          to provide a specific reason.
        </p>

        <h3 className="text-lg font-semibold mt-6 mb-3">5. Modification and Termination</h3>
        <ul className="list-disc pl-6 mb-4 space-y-1">
          <li>
            <strong>Moderator Rights:</strong> Subreddit moderators have the absolute right to
            remove any launch, comment, or user from the App for any reason, including violation of
            community standards.
          </li>
          <li>
            <strong>App Modification:</strong> We reserve the right to modify Launch-hub-app app (or
            your access to it) at any time, especially if required by Reddit's platform changes.
          </li>
        </ul>

        <h3 className="text-lg font-semibold mt-6 mb-3">
          6. Disclaimers & Limitation of Liability
        </h3>
        <ul className="list-disc pl-6 mb-4 space-y-1">
          <li>
            <strong>"As-Is" Service:</strong> Launch-hub-app is provided "as-is." We do not
            guarantee that the App will be bug-free or that Reddit's Devvit platform will remain
            accessible.
          </li>
          <li>
            <strong>No Endorsement:</strong> A product's presence on Launch-hub-app does not
            constitute an endorsement by Launch-hub-app or Reddit. Users interact with launched
            products at their own risk. Votes are a measure of community sentiment only and do not
            constitute a verification, endorsement, or vetting of the product's safety or legality.
          </li>
          <li>
            <strong>Liability:</strong> To the maximum extent permitted by law, Launch-hub-app and
            its developers shall not be liable for any indirect, incidental, or consequential
            damages arising from your use of the App.
          </li>
        </ul>
        <p className="mb-4">
          Launch-hub-app is a directory of external products. Launch-hub-app contains links to
          third-party websites. We do not monitor, endorse, or have any control over the content,
          privacy policies, or practices of any third-party sites. You access external links at your
          own risk.
        </p>

        <h3 className="text-lg font-semibold mt-6 mb-3">7. Changes to Terms</h3>
        <p className="mb-4">
          We may update these Terms from time to time. Your continued use of the App after changes
          are posted constitutes your acceptance of the new Terms.
        </p>
      </article>
    </div>
  );
};
