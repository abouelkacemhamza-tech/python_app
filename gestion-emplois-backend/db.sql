--
-- PostgreSQL database dump
--

\restrict cPAtpCmHb6XzixFFChfSdp6Mu9T6E63auYvvssatvzrFr4aexfR6BPyVeQoVPIB

-- Dumped from database version 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: activity; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.activity (
    id text NOT NULL,
    module_id text NOT NULL,
    activity_type text NOT NULL,
    duration_hours integer NOT NULL,
    student_count integer NOT NULL,
    tp_group_id text,
    CONSTRAINT activity_check CHECK (((activity_type = 'TP'::text) = (tp_group_id IS NOT NULL))),
    CONSTRAINT activity_duration_hours_check CHECK ((duration_hours = ANY (ARRAY[2, 4]))),
    CONSTRAINT activity_student_count_check CHECK ((student_count > 0))
);


ALTER TABLE public.activity OWNER TO emp;

--
-- Name: activity_type; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.activity_type (
    code text NOT NULL
);


ALTER TABLE public.activity_type OWNER TO emp;

--
-- Name: cohort; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.cohort (
    id text NOT NULL,
    major_id text NOT NULL,
    academic_year integer NOT NULL,
    student_count integer NOT NULL,
    CONSTRAINT cohort_academic_year_check CHECK ((academic_year > 0)),
    CONSTRAINT cohort_student_count_check CHECK ((student_count > 0))
);


ALTER TABLE public.cohort OWNER TO emp;

--
-- Name: day; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.day (
    code text NOT NULL,
    day_order integer NOT NULL,
    name text NOT NULL
);


ALTER TABLE public.day OWNER TO emp;

--
-- Name: major; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.major (
    id text NOT NULL,
    name text NOT NULL
);


ALTER TABLE public.major OWNER TO emp;

--
-- Name: module; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.module (
    id text NOT NULL,
    name text NOT NULL,
    cohort_id text NOT NULL,
    weekly_hours integer NOT NULL,
    two_hour_type text,
    CONSTRAINT module_check CHECK ((((weekly_hours = 2) AND (two_hour_type = ANY (ARRAY['COURSE'::text, 'TD'::text, 'TP'::text]))) OR ((weekly_hours <> 2) AND (two_hour_type IS NULL)))),
    CONSTRAINT module_weekly_hours_check CHECK ((weekly_hours = ANY (ARRAY[2, 4, 6])))
);


ALTER TABLE public.module OWNER TO emp;

--
-- Name: module_teacher; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.module_teacher (
    module_id text NOT NULL,
    activity_type text NOT NULL,
    teacher_id text NOT NULL
);


ALTER TABLE public.module_teacher OWNER TO emp;

--
-- Name: placement; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.placement (
    run_id integer NOT NULL,
    activity_id text NOT NULL,
    day text NOT NULL,
    start_slot text NOT NULL,
    teacher_id text NOT NULL,
    room_id text NOT NULL
);


ALTER TABLE public.placement OWNER TO emp;

--
-- Name: placement_slot; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.placement_slot (
    run_id integer NOT NULL,
    activity_id text NOT NULL,
    day text NOT NULL,
    slot text NOT NULL,
    teacher_id text NOT NULL,
    room_id text NOT NULL
);


ALTER TABLE public.placement_slot OWNER TO emp;

--
-- Name: room; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.room (
    id text NOT NULL,
    name text NOT NULL,
    capacity integer NOT NULL,
    CONSTRAINT room_capacity_check CHECK ((capacity > 0))
);


ALTER TABLE public.room OWNER TO emp;

--
-- Name: room_type; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.room_type (
    room_id text NOT NULL,
    activity_type text NOT NULL
);


ALTER TABLE public.room_type OWNER TO emp;

--
-- Name: teacher; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.teacher (
    id text NOT NULL,
    name text NOT NULL,
    max_weekly_hours integer NOT NULL,
    CONSTRAINT teacher_max_weekly_hours_check CHECK ((max_weekly_hours > 0))
);


ALTER TABLE public.teacher OWNER TO emp;

--
-- Name: time_slot; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.time_slot (
    code text NOT NULL,
    slot_order integer NOT NULL,
    start_time text NOT NULL,
    end_time text NOT NULL,
    can_start_4h integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.time_slot OWNER TO emp;

--
-- Name: timetable_run; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.timetable_run (
    id integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    method text NOT NULL,
    mode text NOT NULL,
    is_valid boolean NOT NULL,
    hard_violations integer DEFAULT 0 NOT NULL,
    soft_score double precision,
    is_published boolean DEFAULT false NOT NULL,
    CONSTRAINT timetable_run_method_check CHECK ((method = ANY (ARRAY['rl'::text, 'greedy'::text, 'rl-sampled'::text]))),
    CONSTRAINT timetable_run_mode_check CHECK ((mode = ANY (ARRAY['rl'::text, 'greedy'::text, 'best'::text])))
);


ALTER TABLE public.timetable_run OWNER TO emp;

--
-- Name: timetable_run_id_seq; Type: SEQUENCE; Schema: public; Owner: emp
--

ALTER TABLE public.timetable_run ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.timetable_run_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: tp_group; Type: TABLE; Schema: public; Owner: emp
--

CREATE TABLE public.tp_group (
    id text NOT NULL,
    cohort_id text NOT NULL,
    student_count integer NOT NULL,
    CONSTRAINT tp_group_student_count_check CHECK ((student_count > 0))
);


ALTER TABLE public.tp_group OWNER TO emp;

--
-- Name: v_teacher_load; Type: VIEW; Schema: public; Owner: emp
--

CREATE VIEW public.v_teacher_load AS
 SELECT p.run_id,
    te.id AS teacher_id,
    te.max_weekly_hours,
    sum(a.duration_hours) AS scheduled_hours
   FROM ((public.placement p
     JOIN public.activity a ON ((a.id = p.activity_id)))
     JOIN public.teacher te ON ((te.id = p.teacher_id)))
  GROUP BY p.run_id, te.id, te.max_weekly_hours;


ALTER VIEW public.v_teacher_load OWNER TO emp;

--
-- Name: v_timetable; Type: VIEW; Schema: public; Owner: emp
--

CREATE VIEW public.v_timetable AS
 SELECT p.run_id,
    a.id AS activity_id,
    m.name AS module,
    c.id AS cohort,
    g.id AS tp_group,
    a.activity_type,
    p.day,
    p.start_slot,
    t.start_time,
    p.teacher_id,
    p.room_id,
    a.duration_hours
   FROM ((((((public.placement p
     JOIN public.activity a ON ((a.id = p.activity_id)))
     JOIN public.module m ON ((m.id = a.module_id)))
     JOIN public.cohort c ON ((c.id = m.cohort_id)))
     JOIN public.time_slot t ON ((t.code = p.start_slot)))
     JOIN public.day d ON ((d.code = p.day)))
     LEFT JOIN public.tp_group g ON ((g.id = a.tp_group_id)));


ALTER VIEW public.v_timetable OWNER TO emp;

--
-- Name: activity activity_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.activity
    ADD CONSTRAINT activity_pkey PRIMARY KEY (id);


--
-- Name: activity_type activity_type_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.activity_type
    ADD CONSTRAINT activity_type_pkey PRIMARY KEY (code);


--
-- Name: cohort cohort_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.cohort
    ADD CONSTRAINT cohort_pkey PRIMARY KEY (id);


--
-- Name: day day_day_order_key; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.day
    ADD CONSTRAINT day_day_order_key UNIQUE (day_order);


--
-- Name: day day_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.day
    ADD CONSTRAINT day_pkey PRIMARY KEY (code);


--
-- Name: major major_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.major
    ADD CONSTRAINT major_pkey PRIMARY KEY (id);


--
-- Name: module module_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.module
    ADD CONSTRAINT module_pkey PRIMARY KEY (id);


--
-- Name: module_teacher module_teacher_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.module_teacher
    ADD CONSTRAINT module_teacher_pkey PRIMARY KEY (module_id, activity_type, teacher_id);


--
-- Name: placement placement_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement
    ADD CONSTRAINT placement_pkey PRIMARY KEY (run_id, activity_id);


--
-- Name: placement_slot placement_slot_run_id_room_id_day_slot_key; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement_slot
    ADD CONSTRAINT placement_slot_run_id_room_id_day_slot_key UNIQUE (run_id, room_id, day, slot);


--
-- Name: placement_slot placement_slot_run_id_teacher_id_day_slot_key; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement_slot
    ADD CONSTRAINT placement_slot_run_id_teacher_id_day_slot_key UNIQUE (run_id, teacher_id, day, slot);


--
-- Name: room room_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.room
    ADD CONSTRAINT room_pkey PRIMARY KEY (id);


--
-- Name: room_type room_type_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.room_type
    ADD CONSTRAINT room_type_pkey PRIMARY KEY (room_id, activity_type);


--
-- Name: teacher teacher_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.teacher
    ADD CONSTRAINT teacher_pkey PRIMARY KEY (id);


--
-- Name: time_slot time_slot_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.time_slot
    ADD CONSTRAINT time_slot_pkey PRIMARY KEY (code);


--
-- Name: time_slot time_slot_slot_order_key; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.time_slot
    ADD CONSTRAINT time_slot_slot_order_key UNIQUE (slot_order);


--
-- Name: timetable_run timetable_run_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.timetable_run
    ADD CONSTRAINT timetable_run_pkey PRIMARY KEY (id);


--
-- Name: tp_group tp_group_pkey; Type: CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.tp_group
    ADD CONSTRAINT tp_group_pkey PRIMARY KEY (id);


--
-- Name: ix_activity_module; Type: INDEX; Schema: public; Owner: emp
--

CREATE INDEX ix_activity_module ON public.activity USING btree (module_id);


--
-- Name: ix_cohort_major; Type: INDEX; Schema: public; Owner: emp
--

CREATE INDEX ix_cohort_major ON public.cohort USING btree (major_id);


--
-- Name: ix_module_cohort; Type: INDEX; Schema: public; Owner: emp
--

CREATE INDEX ix_module_cohort ON public.module USING btree (cohort_id);


--
-- Name: ix_place_room; Type: INDEX; Schema: public; Owner: emp
--

CREATE INDEX ix_place_room ON public.placement USING btree (run_id, room_id);


--
-- Name: ix_place_teacher; Type: INDEX; Schema: public; Owner: emp
--

CREATE INDEX ix_place_teacher ON public.placement USING btree (run_id, teacher_id);


--
-- Name: ix_tpgroup_cohort; Type: INDEX; Schema: public; Owner: emp
--

CREATE INDEX ix_tpgroup_cohort ON public.tp_group USING btree (cohort_id);


--
-- Name: activity activity_activity_type_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.activity
    ADD CONSTRAINT activity_activity_type_fkey FOREIGN KEY (activity_type) REFERENCES public.activity_type(code);


--
-- Name: activity activity_module_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.activity
    ADD CONSTRAINT activity_module_id_fkey FOREIGN KEY (module_id) REFERENCES public.module(id);


--
-- Name: activity activity_tp_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.activity
    ADD CONSTRAINT activity_tp_group_id_fkey FOREIGN KEY (tp_group_id) REFERENCES public.tp_group(id);


--
-- Name: cohort cohort_major_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.cohort
    ADD CONSTRAINT cohort_major_id_fkey FOREIGN KEY (major_id) REFERENCES public.major(id);


--
-- Name: module module_cohort_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.module
    ADD CONSTRAINT module_cohort_id_fkey FOREIGN KEY (cohort_id) REFERENCES public.cohort(id);


--
-- Name: module_teacher module_teacher_activity_type_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.module_teacher
    ADD CONSTRAINT module_teacher_activity_type_fkey FOREIGN KEY (activity_type) REFERENCES public.activity_type(code);


--
-- Name: module_teacher module_teacher_module_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.module_teacher
    ADD CONSTRAINT module_teacher_module_id_fkey FOREIGN KEY (module_id) REFERENCES public.module(id);


--
-- Name: module_teacher module_teacher_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.module_teacher
    ADD CONSTRAINT module_teacher_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.teacher(id);


--
-- Name: module module_two_hour_type_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.module
    ADD CONSTRAINT module_two_hour_type_fkey FOREIGN KEY (two_hour_type) REFERENCES public.activity_type(code);


--
-- Name: placement placement_activity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement
    ADD CONSTRAINT placement_activity_id_fkey FOREIGN KEY (activity_id) REFERENCES public.activity(id);


--
-- Name: placement placement_day_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement
    ADD CONSTRAINT placement_day_fkey FOREIGN KEY (day) REFERENCES public.day(code);


--
-- Name: placement placement_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement
    ADD CONSTRAINT placement_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.room(id);


--
-- Name: placement placement_run_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement
    ADD CONSTRAINT placement_run_id_fkey FOREIGN KEY (run_id) REFERENCES public.timetable_run(id) ON DELETE CASCADE;


--
-- Name: placement_slot placement_slot_day_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement_slot
    ADD CONSTRAINT placement_slot_day_fkey FOREIGN KEY (day) REFERENCES public.day(code);


--
-- Name: placement_slot placement_slot_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement_slot
    ADD CONSTRAINT placement_slot_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.room(id);


--
-- Name: placement_slot placement_slot_run_id_activity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement_slot
    ADD CONSTRAINT placement_slot_run_id_activity_id_fkey FOREIGN KEY (run_id, activity_id) REFERENCES public.placement(run_id, activity_id) ON DELETE CASCADE;


--
-- Name: placement_slot placement_slot_slot_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement_slot
    ADD CONSTRAINT placement_slot_slot_fkey FOREIGN KEY (slot) REFERENCES public.time_slot(code);


--
-- Name: placement_slot placement_slot_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement_slot
    ADD CONSTRAINT placement_slot_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.teacher(id);


--
-- Name: placement placement_start_slot_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement
    ADD CONSTRAINT placement_start_slot_fkey FOREIGN KEY (start_slot) REFERENCES public.time_slot(code);


--
-- Name: placement placement_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.placement
    ADD CONSTRAINT placement_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.teacher(id);


--
-- Name: room_type room_type_activity_type_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.room_type
    ADD CONSTRAINT room_type_activity_type_fkey FOREIGN KEY (activity_type) REFERENCES public.activity_type(code);


--
-- Name: room_type room_type_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.room_type
    ADD CONSTRAINT room_type_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.room(id);


--
-- Name: tp_group tp_group_cohort_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: emp
--

ALTER TABLE ONLY public.tp_group
    ADD CONSTRAINT tp_group_cohort_id_fkey FOREIGN KEY (cohort_id) REFERENCES public.cohort(id);


--
-- PostgreSQL database dump complete
--

\unrestrict cPAtpCmHb6XzixFFChfSdp6Mu9T6E63auYvvssatvzrFr4aexfR6BPyVeQoVPIB

