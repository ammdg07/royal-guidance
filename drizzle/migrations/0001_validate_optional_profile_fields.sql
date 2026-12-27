CREATE OR REPLACE FUNCTION public.validate_profile_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.full_name := regexp_replace(btrim(coalesce(NEW.full_name, '')), '[[:space:]]+', ' ', 'g');
  NEW.national_id := regexp_replace(translate(coalesce(NEW.national_id, ''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '[^0-9]', '', 'g');
  NEW.mobile := regexp_replace(translate(coalesce(NEW.mobile, ''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '[^0-9]', '', 'g');
  IF NEW.full_name <> '' AND (
    char_length(NEW.full_name) > 100
    OR NOT (NEW.full_name ~ '^[A-Za-z ]+$' OR NEW.full_name ~ '^[؀-ۿ ]+$')
    OR NEW.full_name !~ '^[[:alpha:]]{2,}( [[:alpha:]]{2,})+$'
    OR lower(NEW.full_name) ~ '(.)\1\1'
  ) THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'يرجى إدخال اسم من كلمتين على الأقل، كل كلمة حرفان فأكثر، دون أرقام أو رموز أو تكرار الحرف ثلاث مرات متتالية';
  END IF;
  IF NEW.national_id <> '' AND NEW.national_id !~ '^[12][0-9]{9}$' THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'رقم الهوية أو الإقامة يجب أن يتكون من 10 أرقام ويبدأ بـ 1 أو 2';
  END IF;
  IF NEW.mobile <> '' AND NEW.mobile !~ '^05[0-9]{8}$' THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'رقم الجوال غير صحيح، يجب أن يبدأ بـ 05 ويتكون من 10 أرقام';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_profile_fields() FROM PUBLIC;
CREATE TRIGGER profiles_validate_fields BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.validate_profile_fields();