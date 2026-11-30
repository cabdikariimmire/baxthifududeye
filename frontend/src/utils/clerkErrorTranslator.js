/**
 * Translates Clerk v6 errors (ClerkError / ClerkGlobalHookError / field error)
 * into clear Arabic or English messages for the user interface.
 */
export function formatClerkError(err, isRtl = true) {
  if (!err) return '';

  const firstRaw = err?.errors?.[0] || err?.raw?.[0] || err;
  const code = firstRaw?.code || err?.code || '';
  const minLen = firstRaw?.meta?.minimum_length || 15;
  const rawMsg =
    firstRaw?.longMessage ||
    firstRaw?.message ||
    err?.longMessage ||
    err?.message ||
    '';

  if (!isRtl) {
    return rawMsg || 'Authentication failed. Please check your details and try again.';
  }

  switch (code) {
    case 'form_identifier_not_found':
      return 'لا يوجد حساب مسجل بهذا البريد الإلكتروني. يمكنك إنشاء حساب جديد أولاً.';
    case 'form_password_incorrect':
      return 'كلمة المرور غير صحيحة. تأكد منها أو استخدم خيار الدخول برمز البريد الإلكتروني.';
    case 'strategy_for_user_invalid':
    case 'form_password_not_set':
      return 'هذا الحساب مسجل عبر Google أو بدون كلمة مرور. استخدم زر Google أو الدخول برمز البريد الإلكتروني.';
    case 'form_identifier_exists':
      return 'هذا البريد الإلكتروني مسجل بالفعل. يرجى تسجيل الدخول بدلاً من إنشاء حساب جديد.';
    case 'form_password_length_too_short':
      return `كلمة المرور قصيرة جداً؛ يجب ألا تقل عن ${minLen} حرفاً لضمان أمان حسابك.`;
    case 'form_password_pwned':
      return 'كلمة المرور هذه شائعة أو مكشوفة سابقاً. يرجى اختيار كلمة مرور أقوى وأكثر تميزاً.';
    case 'form_password_validation_failed':
      return `كلمة المرور لا تستوفي شروط الأمان (الحد الأدنى ${minLen} حرفاً).`;
    case 'form_code_incorrect':
      return 'رمز التحقق غير صحيح. يرجى التأكد من الرمز المكون من ٦ أرقام.';
    case 'verification_expired':
      return 'انتهت صلاحية رمز التحقق. اضغط على «إعادة إرسال الرمز» للحصول على رمز جديد.';
    case 'verification_failed':
      return 'تعذر التحقق من الرمز بعد عدة محاولات. يرجى طلب رمز جديد.';
    case 'too_many_requests':
      return 'تم إرسال طلبات كثيرة في وقت قصير. يرجى الانتظار قليلاً ثم المحاولة مجدداً.';
    case 'session_exists':
      return 'أنت مسجل الدخول بالفعل في هذه الجلسة.';
    case 'form_param_format_invalid':
      return 'صيغة البريد الإلكتروني غير صحيحة.';
    default:
      break;
  }

  if (/15 characters|minimum length/i.test(rawMsg)) {
    return `يجب أن تتكون كلمة المرور من ${minLen} حرفاً على الأقل.`;
  }
  if (/data breach|pwned/i.test(rawMsg)) {
    return 'يرجى اختيار كلمة مرور أقوى غير مستخدمة في تسريبات سابقة.';
  }
  if (/couldn't find your account|not found/i.test(rawMsg)) {
    return 'لم يتم العثور على حساب بهذا البريد الإلكتروني. أنشئ حساباً جديداً أولاً.';
  }
  if (/password is incorrect/i.test(rawMsg)) {
    return 'كلمة المرور غير صحيحة.';
  }
  if (/already signed in|session already exists/i.test(rawMsg)) {
    return 'أنت مسجل الدخول بالفعل.';
  }

  return rawMsg || 'تعذر إتمام العملية، يرجى التحقق من البيانات والمحاولة مرة أخرى.';
}
