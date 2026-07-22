import welcome from './welcome';
import verifyEmail from './verify-email';
import resetPassword from './reset-password';
import achievementUnlocked from './achievement-unlocked';
import weeklyReport from './weekly-report';

const templates: Record<string, (vars: Record<string, any>) => string> = {
  welcome,
  verifyEmail,
  resetPassword,
  achievementUnlocked,
  weeklyReport,
};

export function renderTemplate(name: string, variables: Record<string, any>): string {
  const templateFn = templates[name];
  if (!templateFn) {
    throw new Error(
      `Template "${name}" not found. Available templates: ${Object.keys(templates).join(', ')}`,
    );
  }
  return templateFn(variables);
}

export { templates };
export { default as welcome } from './welcome';
export { default as verifyEmail } from './verify-email';
export { default as resetPassword } from './reset-password';
export { default as achievementUnlocked } from './achievement-unlocked';
export { default as weeklyReport } from './weekly-report';
