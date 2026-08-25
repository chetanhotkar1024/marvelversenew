DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

CREATE POLICY "Public profiles or own profile are viewable"
ON public.profiles
FOR SELECT
USING (public_profile = true OR auth.uid() = id);