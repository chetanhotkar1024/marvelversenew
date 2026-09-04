-- roles
CREATE TYPE public.app_role AS ENUM ('admin','moderator','user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- connection vocabulary
CREATE TYPE public.connection_importance AS ENUM ('essential','recommended','optional','unconfirmed');
CREATE TYPE public.connection_confidence AS ENUM ('confirmed','unconfirmed');
CREATE TYPE public.connection_type AS ENUM (
  'character','story','timeline','universe','multiverse','event',
  'direct_sequel','direct_prequel','post_credit','setup','payoff'
);

CREATE TABLE public.title_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_slug text NOT NULL,
  target_slug text NOT NULL,
  relationship_type public.connection_type NOT NULL,
  importance public.connection_importance NOT NULL,
  confidence public.connection_confidence NOT NULL DEFAULT 'confirmed',
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT title_connections_not_self CHECK (source_slug <> target_slug),
  CONSTRAINT title_connections_reason_len CHECK (char_length(btrim(reason)) >= 10),
  UNIQUE (source_slug, target_slug, relationship_type)
);
CREATE INDEX title_connections_target_idx ON public.title_connections (target_slug);
CREATE INDEX title_connections_source_idx ON public.title_connections (source_slug);

GRANT SELECT ON public.title_connections TO anon;
GRANT SELECT ON public.title_connections TO authenticated;
GRANT ALL ON public.title_connections TO service_role;
ALTER TABLE public.title_connections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Connections are public" ON public.title_connections FOR SELECT USING (true);
CREATE POLICY "Admins insert connections" ON public.title_connections FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins update connections" ON public.title_connections FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins delete connections" ON public.title_connections FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER title_connections_updated_at BEFORE UPDATE ON public.title_connections FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- saved plans
CREATE TABLE public.preparation_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_slug text NOT NULL,
  name text,
  mode text NOT NULL DEFAULT 'recommended',
  options jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, target_slug)
);
CREATE INDEX preparation_plans_user_idx ON public.preparation_plans (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.preparation_plans TO authenticated;
GRANT ALL ON public.preparation_plans TO service_role;
ALTER TABLE public.preparation_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own plans" ON public.preparation_plans FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER preparation_plans_updated_at BEFORE UPDATE ON public.preparation_plans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- curated starter connections (verified, publicly announced information only)
INSERT INTO public.title_connections (source_slug, target_slug, relationship_type, importance, confidence, reason) VALUES
-- Avengers: Doomsday
('avengers-infinity-war','avengers-doomsday','event','essential','confirmed','Establishes the Avengers team-up scale and the losses that still define the roster heading into this crossover.'),
('avengers-endgame','avengers-doomsday','event','essential','confirmed','Ends the Infinity Saga and resets which Avengers are active, retired or gone before this next team-up.'),
('loki-s1','avengers-doomsday','multiverse','essential','confirmed','Introduces the TVA, the Sacred Timeline and the variant concept that the multiverse crossover is built on.'),
('loki-s2','avengers-doomsday','multiverse','essential','confirmed','Ends with the multiverse branching freely, the state of reality this film begins from.'),
('doctor-strange-in-the-multiverse-of-madness','avengers-doomsday','multiverse','essential','confirmed','Shows incursions and alternate-universe Marvel teams, the mechanic driving this crossover.'),
('ant-man-and-the-wasp-quantumania','avengers-doomsday','story','recommended','confirmed','Sets up the multiversal Kang threat whose collapse reshaped the road to this film.'),
('the-fantastic-four-first-steps','avengers-doomsday','character','essential','confirmed','Introduces the Fantastic Four, who are confirmed to appear in this film, and their Doctor Doom conflict.'),
('spider-man-no-way-home','avengers-doomsday','multiverse','recommended','confirmed','First major cross-studio multiverse collision, establishing how far the barriers can break.'),
('thunderbolts','avengers-doomsday','character','recommended','confirmed','Assembles the New Avengers line-up whose members carry into this crossover.'),
('captain-america-brave-new-world','avengers-doomsday','character','recommended','confirmed','Establishes Sam Wilson as Captain America and the current political state of the team.'),
('x-men-days-of-future-past','avengers-doomsday','character','recommended','confirmed','Reintroduces the original Fox X-Men cast, several of whom are confirmed in this film''s ensemble.'),
('deadpool-wolverine','avengers-doomsday','multiverse','recommended','confirmed','Confirms the Fox universe survives inside the multiverse and that its characters can cross over.'),
('wandavision-s1','avengers-doomsday','character','optional','confirmed','Gives context on Wanda, Vision and the White Vision thread feeding later multiverse stories.'),
('avengers-age-of-ultron','avengers-doomsday','character','optional','confirmed','Origin of Vision and the Maximoff twins, background for the newer generation of Avengers.'),
('captain-america-civil-war','avengers-doomsday','story','optional','confirmed','Fractures the Avengers and explains the mistrust the team still carries.'),
('secret-invasion-s1','avengers-doomsday','story','unconfirmed','unconfirmed','Recent shake-up to Earth''s defences that may or may not feed into this crossover.'),
('eternals','avengers-doomsday','story','unconfirmed','unconfirmed','Introduces cosmic powers and an unresolved Celestial event whose relevance here is not confirmed.'),
-- Avengers: Secret Wars
('avengers-doomsday','avengers-secret-wars','direct_prequel','essential','confirmed','Directly precedes this film as the first half of the two-part Avengers finale.'),
('avengers-endgame','avengers-secret-wars','event','essential','confirmed','The previous saga-ending crossover this film is built to answer.'),
('doctor-strange-in-the-multiverse-of-madness','avengers-secret-wars','multiverse','essential','confirmed','Establishes incursions between universes, the central danger of a Secret Wars story.'),
('loki-s2','avengers-secret-wars','multiverse','essential','confirmed','Leaves the multiverse branching without control, the situation this finale must resolve.'),
('the-fantastic-four-first-steps','avengers-secret-wars','character','recommended','confirmed','Introduces the Fantastic Four and their universe ahead of the saga finale.'),
('spider-man-no-way-home','avengers-secret-wars','multiverse','optional','confirmed','Shows the human cost of broken universe barriers on a smaller scale.'),
-- Spider-Man: Brand New Day
('spider-man-homecoming','spider-man-brand-new-day','character','essential','confirmed','Starts this Peter Parker''s story and his mentor relationship with Stark.'),
('spider-man-far-from-home','spider-man-brand-new-day','direct_prequel','essential','confirmed','Ends with Peter''s identity exposed, the crisis that leads into the next chapter.'),
('spider-man-no-way-home','spider-man-brand-new-day','direct_prequel','essential','confirmed','Directly precedes this film: Peter is erased from everyone''s memory and starts over alone.'),
('captain-america-civil-war','spider-man-brand-new-day','character','recommended','confirmed','Peter Parker''s first appearance in this continuity.'),
('daredevil-born-again-s1','spider-man-brand-new-day','character','recommended','confirmed','Continues Matt Murdock and Wilson Fisk''s New York story, which overlaps Peter''s city-level world.'),
('avengers-endgame','spider-man-brand-new-day','story','optional','confirmed','Explains the loss of Tony Stark that shapes Peter''s outlook.'),
-- Spider-Man: No Way Home
('spider-man-far-from-home','spider-man-no-way-home','direct_prequel','essential','confirmed','Ends on the identity reveal that this film opens with.'),
('spider-man-homecoming','spider-man-no-way-home','character','essential','confirmed','Establishes Peter, Ned and MJ and the stakes of his secret identity.'),
('doctor-strange','spider-man-no-way-home','character','essential','confirmed','Introduces Strange and the rules of magic Peter asks him to break.'),
('loki-s1','spider-man-no-way-home','multiverse','recommended','confirmed','Explains variants and the multiverse the spell tears open.'),
('spider-man','spider-man-no-way-home','character','recommended','confirmed','Origin of the Raimi Spider-Man and Green Goblin who return here.'),
('spider-man-2','spider-man-no-way-home','character','recommended','confirmed','Introduces Doctor Octopus, a returning antagonist in this film.'),
('spider-man-3','spider-man-no-way-home','character','optional','confirmed','Completes the Raimi trilogy arc for the returning Peter Parker.'),
('the-amazing-spider-man','spider-man-no-way-home','character','recommended','confirmed','Introduces the Lizard and the Webb Peter Parker who returns here.'),
('the-amazing-spider-man-2','spider-man-no-way-home','character','recommended','confirmed','Sets up Electro and the loss that defines this returning Peter''s arc.'),
('avengers-endgame','spider-man-no-way-home','story','optional','confirmed','Provides the grief over Tony Stark that motivates Peter throughout.'),
-- The Fantastic Four: First Steps
('the-fantastic-four-first-steps','avengers-doomsday','universe','optional','confirmed','Establishes the separate universe the team is pulled from into the crossover.'),
-- Thunderbolts*
('the-falcon-and-the-winter-soldier-s1','thunderbolts','character','essential','confirmed','Introduces John Walker and continues Bucky Barnes'' story into this team.'),
('black-widow','thunderbolts','character','essential','confirmed','Introduces Yelena Belova, Red Guardian and Taskmaster.'),
('hawkeye-s1','thunderbolts','character','recommended','confirmed','Follows Yelena directly after Black Widow and sets her current motivation.'),
('ant-man-and-the-wasp-quantumania','thunderbolts','character','optional','confirmed','Continues Ghost''s thread from the Ant-Man films.'),
('captain-america-brave-new-world','thunderbolts','story','recommended','confirmed','Establishes the current government and Valentina''s growing influence.'),
-- Captain America: Brave New World
('the-falcon-and-the-winter-soldier-s1','captain-america-brave-new-world','direct_prequel','essential','confirmed','Sam Wilson takes up the shield at the end of this series.'),
('the-incredible-hulk','captain-america-brave-new-world','character','essential','confirmed','Introduces Thaddeus Ross and Samuel Sterns, both central here.'),
('eternals','captain-america-brave-new-world','story','recommended','confirmed','Leaves behind the emergence in the ocean that this film''s conflict revolves around.'),
('captain-america-the-winter-soldier','captain-america-brave-new-world','story','optional','confirmed','Sets the political-thriller tone and Sam''s partnership with Steve Rogers.'),
-- Deadpool & Wolverine
('deadpool','deadpool-wolverine','character','essential','confirmed','Origin of this Deadpool and his supporting cast.'),
('deadpool-2','deadpool-wolverine','direct_prequel','essential','confirmed','Ends with the time-travel device Wade uses at the start of this film.'),
('loki-s1','deadpool-wolverine','multiverse','essential','confirmed','Introduces the TVA, which drives this film''s plot.'),
('logan','deadpool-wolverine','character','recommended','confirmed','The death of Wolverine that this film directly addresses.'),
('x-men-the-last-stand','deadpool-wolverine','character','optional','confirmed','Background for several returning Fox-era mutants.'),
-- Doctor Strange in the Multiverse of Madness
('wandavision-s1','doctor-strange-in-the-multiverse-of-madness','direct_prequel','essential','confirmed','Wanda''s grief and the Darkhold from this series drive her role in the film.'),
('doctor-strange','doctor-strange-in-the-multiverse-of-madness','character','essential','confirmed','Origin of Strange, Wong and Mordo.'),
('spider-man-no-way-home','doctor-strange-in-the-multiverse-of-madness','direct_prequel','essential','confirmed','The spell that cracks the multiverse happens immediately before this film.'),
('loki-s1','doctor-strange-in-the-multiverse-of-madness','multiverse','recommended','confirmed','Explains branching timelines and incursions.'),
('what-if-s1','doctor-strange-in-the-multiverse-of-madness','multiverse','optional','unconfirmed','Alternate-universe anthology that may add context to the variants seen here.'),
-- Loki S2 / Loki S1
('the-avengers','loki-s1','character','essential','confirmed','Loki''s defeat and the Tesseract here set up his escape.'),
('avengers-endgame','loki-s1','story','essential','confirmed','The time heist creates the branched Loki this series follows.'),
('loki-s1','loki-s2','direct_prequel','essential','confirmed','Directly precedes this season; He Who Remains dies at its end.'),
('ant-man-and-the-wasp-quantumania','loki-s2','character','optional','confirmed','Expands on Kang variants glimpsed in this season.'),
-- X-Men (MCU)
('x-men-97-s1','x-men-mcu','universe','unconfirmed','unconfirmed','Modern animated continuation of the X-Men; its relationship to this film is not confirmed.'),
('deadpool-wolverine','x-men-mcu','character','recommended','confirmed','Establishes how Fox-era mutants can exist alongside the current universe.'),
('the-marvels','x-men-mcu','multiverse','optional','confirmed','Post-credits scene shows a universe where the X-Men exist.'),
-- Spider-Man: Beyond the Spider-Verse
('spider-man-into-the-spider-verse','spider-man-beyond-the-spider-verse','character','essential','confirmed','Origin of Miles Morales and the animated multiverse.'),
('spider-man-across-the-spider-verse','spider-man-beyond-the-spider-verse','direct_prequel','essential','confirmed','Ends on the cliffhanger this film resolves.'),
-- Daredevil: Born Again
('daredevil-season-1-s1','daredevil-born-again-s1','character','essential','confirmed','Origin of Matt Murdock and Wilson Fisk in this continuity.'),
('daredevil-season-2-s2','daredevil-born-again-s1','character','recommended','confirmed','Introduces the Punisher and Elektra, both part of Matt''s history.'),
('daredevil-season-3-s3','daredevil-born-again-s1','direct_prequel','essential','confirmed','Ends Fisk''s arc where this revival picks it up.'),
('echo-s1','daredevil-born-again-s1','character','recommended','confirmed','Continues Fisk and Maya Lopez''s story immediately before this series.'),
('hawkeye-s1','daredevil-born-again-s1','character','optional','confirmed','Reintroduces Kingpin and Matt Murdock into the current continuity.'),
-- Agatha All Along
('wandavision-s1','agatha-all-along','direct_prequel','essential','confirmed','Introduces Agatha Harkness and leaves her under the spell this series breaks.'),
('doctor-strange-in-the-multiverse-of-madness','agatha-all-along','story','optional','confirmed','Provides context on the Darkhold and witchcraft in this universe.'),
-- The Marvels
('captain-marvel','the-marvels','character','essential','confirmed','Origin of Carol Danvers and her history with the Kree.'),
('ms-marvel-s1','the-marvels','character','essential','confirmed','Introduces Kamala Khan and her bangle.'),
('wandavision-s1','the-marvels','character','recommended','confirmed','Introduces the adult Monica Rambeau and her powers.'),
('secret-invasion-s1','the-marvels','story','optional','confirmed','Updates Nick Fury''s situation in space before this film.'),
-- Guardians Vol. 3
('guardians-of-the-galaxy','guardians-of-the-galaxy-vol-3','character','essential','confirmed','Origin of the team and Rocket''s bond with them.'),
('guardians-of-the-galaxy-vol-2','guardians-of-the-galaxy-vol-3','character','essential','confirmed','Ego, Yondu and the family themes that pay off here.'),
('avengers-endgame','guardians-of-the-galaxy-vol-3','story','essential','confirmed','Explains the alternate-timeline Gamora the team deals with.'),
('the-guardians-of-the-galaxy-holiday-special','guardians-of-the-galaxy-vol-3','direct_prequel','recommended','confirmed','Sets up Knowhere as the team''s home right before this film.'),
-- Black Panther: Wakanda Forever
('black-panther','black-panther-wakanda-forever','direct_prequel','essential','confirmed','Origin of Wakanda, Shuri and Ramonda.'),
('avengers-endgame','black-panther-wakanda-forever','story','optional','confirmed','Context for T''Challa''s absence and the world after the Blip.'),
-- Venom: The Last Dance
('venom','venom-the-last-dance','character','essential','confirmed','Origin of Eddie Brock and the symbiote.'),
('venom-let-there-be-carnage','venom-the-last-dance','direct_prequel','essential','confirmed','Directly precedes this film and ends with Eddie pulled across universes.'),
('spider-man-no-way-home','venom-the-last-dance','multiverse','recommended','confirmed','Explains how Eddie ends up in another universe and what he leaves behind.'),
-- Logan
('x-men-days-of-future-past','logan','timeline','recommended','confirmed','Resets the mutant timeline that leads into this film''s bleak future.'),
('the-wolverine','logan','character','recommended','confirmed','Continues Logan''s late-life arc and his loss of purpose.'),
('x-men','logan','character','optional','confirmed','Establishes Logan and Charles Xavier''s long partnership.'),
-- Avengers: Endgame / Infinity War
('avengers-infinity-war','avengers-endgame','direct_prequel','essential','confirmed','Ends with the snap that this film opens on.'),
('the-avengers','avengers-infinity-war','event','essential','confirmed','First team-up and the Chitauri invasion Thanos ordered.'),
('thor-ragnarok','avengers-infinity-war','direct_prequel','essential','confirmed','Ends moments before this film begins, with Thanos'' ship arriving.'),
('guardians-of-the-galaxy','avengers-infinity-war','character','essential','confirmed','Introduces Thanos, Gamora and Nebula''s history with him.'),
('captain-america-civil-war','avengers-infinity-war','story','recommended','confirmed','Explains why the Avengers are split when Thanos arrives.'),
('black-panther','avengers-infinity-war','character','recommended','confirmed','Establishes Wakanda, the setting of the final battle.'),
('doctor-strange','avengers-infinity-war','character','recommended','confirmed','Introduces Strange and the Time Stone he protects.'),
-- X-Men '97
('x-men-the-animated-series-s1-5','x-men-97-s1','direct_prequel','essential','confirmed','This series is a direct continuation of the 1992 animated show.'),
-- Across the Spider-Verse
('spider-man-into-the-spider-verse','spider-man-across-the-spider-verse','direct_prequel','essential','confirmed','Origin of Miles and his first meeting with Gwen.');