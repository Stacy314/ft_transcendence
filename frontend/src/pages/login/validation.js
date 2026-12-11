// Client-side validation for the login and register forms.
// Keep these rules in sync with backend/app/models/user.rb:
// the backend validates again, the frontend only gives faster feedback.
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]+$/;
export const PASSWORD_MIN = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Returns { fieldName: 'message' } for every invalid field; {} when all is fine.
export function validateLogin({ username, password }) {
  const errors = {};
  if (!username.trim()) errors.username = { key: 'auth.validation.usernameRequired' };
  if (!password) errors.password = { key: 'auth.validation.passwordRequired' };
  return errors;
}

export function validateRegister({
  username,
  email,
  password,
  passwordConfirmation,
}) {
  const errors = {};
  const name = username.trim();

  if (!name) {
    errors.username = { key: 'auth.validation.usernameRequired' };
  } else if (name.length < USERNAME_MIN || name.length > USERNAME_MAX) {
    errors.username = {
      key: 'auth.validation.usernameLength',
      values: { min: USERNAME_MIN, max: USERNAME_MAX },
    };
  } else if (!USERNAME_PATTERN.test(name)) {
    errors.username = { key: 'auth.validation.usernameFormat'};
  }

  if (!email.trim()) {
    errors.email = { key: 'auth.validation.emailRequired' };
  } else if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = { key: 'auth.validation.emailInvalid' };
  }

  if (!password) {
    errors.password = { key: 'auth.validation.passwordRequired' };
  } else if (password.length < PASSWORD_MIN) {
    errors.password = {
      
      key: 'auth.validation.passwordLength',
      values: { min: PASSWORD_MIN },
    };
  }

  if (!passwordConfirmation) {
    errors.passwordConfirmation = { key: 'auth.validation.passwordConfirmationRequired' };
  } else if (passwordConfirmation !== password) {
    errors.passwordConfirmation = { key: 'auth.validation.passwordMismatch' };
  }

  return errors;
}

// The backend names fields in snake_case; the form uses camelCase.
// Turns { password_confirmation: ['...'] } into { passwordConfirmation: '...' }.
export function serverFieldErrors(fields = {}) {
  const errors = {};
  for (const [key, messages] of Object.entries(fields)) {
    const field = key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    errors[field] = Array.isArray(messages) ? messages[0] : String(messages);
  }
  return errors;
}
