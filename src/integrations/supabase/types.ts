export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          actor: string
          category: string
          created_at: string
          details: Json
          id: string
          level: string
          project_id: string | null
          task_id: string | null
        }
        Insert: {
          action: string
          actor?: string
          category?: string
          created_at?: string
          details?: Json
          id?: string
          level?: string
          project_id?: string | null
          task_id?: string | null
        }
        Update: {
          action?: string
          actor?: string
          category?: string
          created_at?: string
          details?: Json
          id?: string
          level?: string
          project_id?: string | null
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_logs_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_prompts: {
        Row: {
          agent_id: string
          created_at: string
          id: string
          note: string | null
          system_prompt: string
          version: number
        }
        Insert: {
          agent_id: string
          created_at?: string
          id?: string
          note?: string | null
          system_prompt: string
          version: number
        }
        Update: {
          agent_id?: string
          created_at?: string
          id?: string
          note?: string | null
          system_prompt?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "agent_prompts_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      agents: {
        Row: {
          allowed_tools: string[]
          avatar_color: string
          communication_style: string
          created_at: string
          current_task_id: string | null
          daily_target: string | null
          department_id: string | null
          employee_code: string
          id: string
          inactive_reason: string | null
          is_active: boolean
          kpi: string | null
          last_active_at: string | null
          model: string
          monthly_budget_idr: number | null
          monthly_target: string | null
          name: string
          permissions: string[]
          prompt_version: number
          responsibilities: string
          role_code: string
          skills: string[]
          sop: string
          sort_order: number
          status: string
          supervisor_id: string | null
          system_prompt: string
          title: string
          updated_at: string
          weekly_target: string | null
        }
        Insert: {
          allowed_tools?: string[]
          avatar_color?: string
          communication_style?: string
          created_at?: string
          current_task_id?: string | null
          daily_target?: string | null
          department_id?: string | null
          employee_code: string
          id?: string
          inactive_reason?: string | null
          is_active?: boolean
          kpi?: string | null
          last_active_at?: string | null
          model?: string
          monthly_budget_idr?: number | null
          monthly_target?: string | null
          name: string
          permissions?: string[]
          prompt_version?: number
          responsibilities?: string
          role_code: string
          skills?: string[]
          sop?: string
          sort_order?: number
          status?: string
          supervisor_id?: string | null
          system_prompt?: string
          title: string
          updated_at?: string
          weekly_target?: string | null
        }
        Update: {
          allowed_tools?: string[]
          avatar_color?: string
          communication_style?: string
          created_at?: string
          current_task_id?: string | null
          daily_target?: string | null
          department_id?: string | null
          employee_code?: string
          id?: string
          inactive_reason?: string | null
          is_active?: boolean
          kpi?: string | null
          last_active_at?: string | null
          model?: string
          monthly_budget_idr?: number | null
          monthly_target?: string | null
          name?: string
          permissions?: string[]
          prompt_version?: number
          responsibilities?: string
          role_code?: string
          skills?: string[]
          sop?: string
          sort_order?: number
          status?: string
          supervisor_id?: string | null
          system_prompt?: string
          title?: string
          updated_at?: string
          weekly_target?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agents_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agents_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      approvals: {
        Row: {
          amount_idr: number | null
          approval_type: string
          created_at: string
          decided_at: string | null
          decision_note: string | null
          details: string | null
          id: string
          project_id: string | null
          requested_by_agent_id: string | null
          status: string
          task_id: string | null
          title: string
        }
        Insert: {
          amount_idr?: number | null
          approval_type?: string
          created_at?: string
          decided_at?: string | null
          decision_note?: string | null
          details?: string | null
          id?: string
          project_id?: string | null
          requested_by_agent_id?: string | null
          status?: string
          task_id?: string | null
          title: string
        }
        Update: {
          amount_idr?: number | null
          approval_type?: string
          created_at?: string
          decided_at?: string | null
          decision_note?: string | null
          details?: string | null
          id?: string
          project_id?: string | null
          requested_by_agent_id?: string | null
          status?: string
          task_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "approvals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_requested_by_agent_id_fkey"
            columns: ["requested_by_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      company_knowledge: {
        Row: {
          access_level: string
          category: string
          content: string
          created_at: string
          id: string
          is_official_decision: boolean
          source: string
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          access_level?: string
          category: string
          content: string
          created_at?: string
          id?: string
          is_official_decision?: boolean
          source?: string
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          access_level?: string
          category?: string
          content?: string
          created_at?: string
          id?: string
          is_official_decision?: boolean
          source?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      company_settings: {
        Row: {
          approval_threshold_idr: number | null
          audience: string | null
          autonomous_enabled: boolean
          brand_colors: string | null
          brand_description: string | null
          brand_fonts: string | null
          brand_name: string | null
          communication_style: string | null
          company_name: string
          company_type: string
          cost_per_1k_tokens_idr: number | null
          culture: string | null
          currency: string
          emergency_at: string | null
          emergency_reason: string | null
          emergency_stop: boolean
          est_tokens_per_step: number
          goals: string | null
          id: number
          language: string
          logo_url: string | null
          max_attempts: number
          max_revisions: number
          max_tasks_per_plan: number
          mission: string | null
          monthly_budget_idr: number | null
          onboarding_completed: boolean
          platforms: string | null
          products: string | null
          scheduled_enabled: boolean
          short_name: string
          slogan: string
          timezone: string
          universal_prompt: string
          updated_at: string
          vision: string | null
          worker_paused_at: string | null
          worker_paused_reason: string | null
        }
        Insert: {
          approval_threshold_idr?: number | null
          audience?: string | null
          autonomous_enabled?: boolean
          brand_colors?: string | null
          brand_description?: string | null
          brand_fonts?: string | null
          brand_name?: string | null
          communication_style?: string | null
          company_name?: string
          company_type?: string
          cost_per_1k_tokens_idr?: number | null
          culture?: string | null
          currency?: string
          emergency_at?: string | null
          emergency_reason?: string | null
          emergency_stop?: boolean
          est_tokens_per_step?: number
          goals?: string | null
          id?: number
          language?: string
          logo_url?: string | null
          max_attempts?: number
          max_revisions?: number
          max_tasks_per_plan?: number
          mission?: string | null
          monthly_budget_idr?: number | null
          onboarding_completed?: boolean
          platforms?: string | null
          products?: string | null
          scheduled_enabled?: boolean
          short_name?: string
          slogan?: string
          timezone?: string
          universal_prompt?: string
          updated_at?: string
          vision?: string | null
          worker_paused_at?: string | null
          worker_paused_reason?: string | null
        }
        Update: {
          approval_threshold_idr?: number | null
          audience?: string | null
          autonomous_enabled?: boolean
          brand_colors?: string | null
          brand_description?: string | null
          brand_fonts?: string | null
          brand_name?: string | null
          communication_style?: string | null
          company_name?: string
          company_type?: string
          cost_per_1k_tokens_idr?: number | null
          culture?: string | null
          currency?: string
          emergency_at?: string | null
          emergency_reason?: string | null
          emergency_stop?: boolean
          est_tokens_per_step?: number
          goals?: string | null
          id?: number
          language?: string
          logo_url?: string | null
          max_attempts?: number
          max_revisions?: number
          max_tasks_per_plan?: number
          mission?: string | null
          monthly_budget_idr?: number | null
          onboarding_completed?: boolean
          platforms?: string | null
          products?: string | null
          scheduled_enabled?: boolean
          short_name?: string
          slogan?: string
          timezone?: string
          universal_prompt?: string
          updated_at?: string
          vision?: string | null
          worker_paused_at?: string | null
          worker_paused_reason?: string | null
        }
        Relationships: []
      }
      departments: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_paused: boolean
          name: string
          sort_order: number
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_paused?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_paused?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          created_at: string
          id: string
          message_type: string
          priority: number
          project_id: string | null
          recipient_agent_id: string | null
          recipient_type: string
          sender_agent_id: string | null
          sender_type: string
          status: string
          subject: string
          task_id: string | null
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          message_type: string
          priority?: number
          project_id?: string | null
          recipient_agent_id?: string | null
          recipient_type?: string
          sender_agent_id?: string | null
          sender_type?: string
          status?: string
          subject: string
          task_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          message_type?: string
          priority?: number
          project_id?: string | null
          recipient_agent_id?: string | null
          recipient_type?: string
          sender_agent_id?: string | null
          sender_type?: string
          status?: string
          subject?: string
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_recipient_agent_id_fkey"
            columns: ["recipient_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_agent_id_fkey"
            columns: ["sender_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          acceptance_criteria: string | null
          actual_cost_idr: number
          budget_idr: number | null
          clarifying_question: string | null
          code: string
          created_at: string
          deadline: string | null
          deliverables: Json
          estimated_cost_idr: number
          final_report: string | null
          id: string
          is_paused: boolean
          name: string
          objective: string | null
          owner_instruction: string
          pic_agent_id: string | null
          priority: number
          progress: number
          schedule_id: string | null
          source: string
          status: string
          strategy: string | null
          updated_at: string
        }
        Insert: {
          acceptance_criteria?: string | null
          actual_cost_idr?: number
          budget_idr?: number | null
          clarifying_question?: string | null
          code?: string
          created_at?: string
          deadline?: string | null
          deliverables?: Json
          estimated_cost_idr?: number
          final_report?: string | null
          id?: string
          is_paused?: boolean
          name: string
          objective?: string | null
          owner_instruction: string
          pic_agent_id?: string | null
          priority?: number
          progress?: number
          schedule_id?: string | null
          source?: string
          status?: string
          strategy?: string | null
          updated_at?: string
        }
        Update: {
          acceptance_criteria?: string | null
          actual_cost_idr?: number
          budget_idr?: number | null
          clarifying_question?: string | null
          code?: string
          created_at?: string
          deadline?: string | null
          deliverables?: Json
          estimated_cost_idr?: number
          final_report?: string | null
          id?: string
          is_paused?: boolean
          name?: string
          objective?: string | null
          owner_instruction?: string
          pic_agent_id?: string | null
          priority?: number
          progress?: number
          schedule_id?: string | null
          source?: string
          status?: string
          strategy?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_pic_agent_id_fkey"
            columns: ["pic_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      schedules: {
        Row: {
          created_at: string
          frequency: string
          id: string
          instruction: string
          is_active: boolean
          last_run_at: string | null
          mode: string
          name: string
          next_run_at: string
          run_hour: number
          run_monthday: number | null
          run_weekday: number | null
        }
        Insert: {
          created_at?: string
          frequency: string
          id?: string
          instruction: string
          is_active?: boolean
          last_run_at?: string | null
          mode?: string
          name: string
          next_run_at: string
          run_hour?: number
          run_monthday?: number | null
          run_weekday?: number | null
        }
        Update: {
          created_at?: string
          frequency?: string
          id?: string
          instruction?: string
          is_active?: boolean
          last_run_at?: string | null
          mode?: string
          name?: string
          next_run_at?: string
          run_hour?: number
          run_monthday?: number | null
          run_weekday?: number | null
        }
        Relationships: []
      }
      task_dependencies: {
        Row: {
          depends_on_task_id: string
          task_id: string
        }
        Insert: {
          depends_on_task_id: string
          task_id: string
        }
        Update: {
          depends_on_task_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_dependencies_depends_on_task_id_fkey"
            columns: ["depends_on_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_dependencies_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_runs: {
        Row: {
          agent_id: string | null
          attempt_no: number
          cost_idr: number
          error: string | null
          finished_at: string | null
          gateway_run_id: string | null
          id: string
          input_tokens: number
          model: string | null
          output_tokens: number
          phase: string
          started_at: string
          status: string
          task_id: string
          worker_holder: string | null
        }
        Insert: {
          agent_id?: string | null
          attempt_no?: number
          cost_idr?: number
          error?: string | null
          finished_at?: string | null
          gateway_run_id?: string | null
          id?: string
          input_tokens?: number
          model?: string | null
          output_tokens?: number
          phase: string
          started_at?: string
          status?: string
          task_id: string
          worker_holder?: string | null
        }
        Update: {
          agent_id?: string | null
          attempt_no?: number
          cost_idr?: number
          error?: string | null
          finished_at?: string | null
          gateway_run_id?: string | null
          id?: string
          input_tokens?: number
          model?: string | null
          output_tokens?: number
          phase?: string
          started_at?: string
          status?: string
          task_id?: string
          worker_holder?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_runs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_runs_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          acceptance_criteria: string | null
          actual_cost_idr: number
          assigned_agent_id: string | null
          attempt_count: number
          blocked_reason: string | null
          code: string
          completed_at: string | null
          created_at: string
          deadline: string | null
          error_log: string | null
          estimated_cost_idr: number
          expected_output: string | null
          id: string
          idempotency_key: string | null
          instruction: string
          kind: string
          locked_by: string | null
          locked_until: string | null
          not_before: string | null
          parent_task_id: string | null
          priority: number
          progress: number
          project_id: string
          qc_feedback: string | null
          qc_score: number | null
          required_tool: string
          result_text: string | null
          revision_count: number
          sort_order: number
          started_at: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          acceptance_criteria?: string | null
          actual_cost_idr?: number
          assigned_agent_id?: string | null
          attempt_count?: number
          blocked_reason?: string | null
          code?: string
          completed_at?: string | null
          created_at?: string
          deadline?: string | null
          error_log?: string | null
          estimated_cost_idr?: number
          expected_output?: string | null
          id?: string
          idempotency_key?: string | null
          instruction: string
          kind?: string
          locked_by?: string | null
          locked_until?: string | null
          not_before?: string | null
          parent_task_id?: string | null
          priority?: number
          progress?: number
          project_id: string
          qc_feedback?: string | null
          qc_score?: number | null
          required_tool?: string
          result_text?: string | null
          revision_count?: number
          sort_order?: number
          started_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          acceptance_criteria?: string | null
          actual_cost_idr?: number
          assigned_agent_id?: string | null
          attempt_count?: number
          blocked_reason?: string | null
          code?: string
          completed_at?: string | null
          created_at?: string
          deadline?: string | null
          error_log?: string | null
          estimated_cost_idr?: number
          expected_output?: string | null
          id?: string
          idempotency_key?: string | null
          instruction?: string
          kind?: string
          locked_by?: string | null
          locked_until?: string | null
          not_before?: string | null
          parent_task_id?: string | null
          priority?: number
          progress?: number
          project_id?: string
          qc_feedback?: string | null
          qc_score?: number | null
          required_tool?: string
          result_text?: string | null
          revision_count?: number
          sort_order?: number
          started_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assigned_agent_id_fkey"
            columns: ["assigned_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      worker_heartbeats: {
        Row: {
          finished_at: string | null
          holder: string
          id: string
          note: string | null
          source: string
          started_at: string
          status: string
          steps_processed: number
        }
        Insert: {
          finished_at?: string | null
          holder: string
          id?: string
          note?: string | null
          source: string
          started_at?: string
          status?: string
          steps_processed?: number
        }
        Update: {
          finished_at?: string | null
          holder?: string
          id?: string
          note?: string | null
          source?: string
          started_at?: string
          status?: string
          steps_processed?: number
        }
        Relationships: []
      }
      worker_locks: {
        Row: {
          holder: string
          locked_until: string
          name: string
        }
        Insert: {
          holder: string
          locked_until: string
          name: string
        }
        Update: {
          holder?: string
          locked_until?: string
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      acquire_worker_lock: {
        Args: { _holder: string; _name: string; _ttl_seconds: number }
        Returns: boolean
      }
      claim_tasks: {
        Args: { _holder: string; _lease_seconds: number; _limit: number }
        Returns: {
          acceptance_criteria: string | null
          actual_cost_idr: number
          assigned_agent_id: string | null
          attempt_count: number
          blocked_reason: string | null
          code: string
          completed_at: string | null
          created_at: string
          deadline: string | null
          error_log: string | null
          estimated_cost_idr: number
          expected_output: string | null
          id: string
          idempotency_key: string | null
          instruction: string
          kind: string
          locked_by: string | null
          locked_until: string | null
          not_before: string | null
          parent_task_id: string | null
          priority: number
          progress: number
          project_id: string
          qc_feedback: string | null
          qc_score: number | null
          required_tool: string
          result_text: string | null
          revision_count: number
          sort_order: number
          started_at: string | null
          status: string
          title: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      release_worker_lock: {
        Args: { _holder: string; _name: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "owner"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["owner"],
    },
  },
} as const
