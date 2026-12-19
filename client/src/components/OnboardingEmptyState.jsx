import { Sparkles } from 'lucide-react';

const EXAMPLES = [
  'Finish project proposal today 4pm !high',
  'Call dentist tomorrow 10am #low',
  'Review weekly goals Friday 6pm !medium',
];

export function OnboardingEmptyState({ onPickExample }) {
  return (
    <div className="card onboarding-card">
      <div className="onboarding-icon">
        <Sparkles size={22} />
      </div>
      <h2 className="section-title">Plan your day in seconds</h2>
      <p className="secondary" style={{ maxWidth: 420, fontSize: '0.92rem' }}>
        Click any example below to add it right away, or type naturally in the bar above.
      </p>

      <div className="onboarding-examples">
        {EXAMPLES.map((phrase) => (
          <button
            key={phrase}
            type="button"
            className="onboarding-pill"
            onClick={() => onPickExample(phrase)}
          >
            <Sparkles size={13} aria-hidden="true" />
            <span>{phrase}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
