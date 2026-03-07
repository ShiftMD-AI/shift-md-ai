
-- Trigger function: create an in-app notification when a DM is inserted
CREATE OR REPLACE FUNCTION public.notify_dm_recipient()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
AS $$
DECLARE
  sender_name text;
BEGIN
  -- Get sender display name
  SELECT COALESCE(display_name, 'Someone') INTO sender_name
  FROM public.profiles
  WHERE user_id = NEW.sender_id
  LIMIT 1;

  -- Only insert notification if recipient has in-app notifications enabled
  INSERT INTO public.notifications (user_id, title, message, type, metadata)
  SELECT
    NEW.recipient_id,
    'New Message from ' || sender_name,
    LEFT(NEW.message, 100),
    'dm',
    jsonb_build_object('sender_id', NEW.sender_id, 'message_id', NEW.id)
  FROM public.profiles
  WHERE user_id = NEW.recipient_id
    AND notification_in_app = true;

  RETURN NEW;
END;
$$;

-- Attach trigger to direct_messages table
CREATE TRIGGER on_dm_insert_notify
  AFTER INSERT ON public.direct_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_dm_recipient();
