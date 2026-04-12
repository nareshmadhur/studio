export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      workspaces: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          base_currency: 'USD' | 'INR';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id?: string;
          name: string;
          base_currency?: 'USD' | 'INR';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          name?: string;
          base_currency?: 'USD' | 'INR';
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      mapping_templates: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          import_kind: Database['public']['Enums']['import_kind'];
          source_type: Database['public']['Enums']['import_source_type'];
          broker_key: string | null;
          template_key: string;
          currency: 'USD' | 'INR';
          field_map: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          import_kind: Database['public']['Enums']['import_kind'];
          source_type?: Database['public']['Enums']['import_source_type'];
          broker_key?: string | null;
          template_key: string;
          currency: 'USD' | 'INR';
          field_map: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          import_kind?: Database['public']['Enums']['import_kind'];
          source_type?: Database['public']['Enums']['import_source_type'];
          broker_key?: string | null;
          template_key?: string;
          currency?: 'USD' | 'INR';
          field_map?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      import_files: {
        Row: {
          id: string;
          workspace_id: string;
          file_name: string;
          source_type: Database['public']['Enums']['import_source_type'];
          mime_type: string | null;
          file_size_bytes: number | null;
          checksum: string | null;
          row_count: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          file_name: string;
          source_type?: Database['public']['Enums']['import_source_type'];
          mime_type?: string | null;
          file_size_bytes?: number | null;
          checksum?: string | null;
          row_count?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          file_name?: string;
          source_type?: Database['public']['Enums']['import_source_type'];
          mime_type?: string | null;
          file_size_bytes?: number | null;
          checksum?: string | null;
          row_count?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
      import_jobs: {
        Row: {
          id: string;
          workspace_id: string;
          import_file_id: string;
          mapping_template_id: string | null;
          import_kind: Database['public']['Enums']['import_kind'];
          status: Database['public']['Enums']['import_job_status'];
          template_key: string | null;
          currency: 'USD' | 'INR';
          total_rows: number;
          valid_rows: number;
          error_rows: number;
          summary: Json;
          started_at: string;
          finished_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          import_file_id: string;
          mapping_template_id?: string | null;
          import_kind: Database['public']['Enums']['import_kind'];
          status?: Database['public']['Enums']['import_job_status'];
          template_key?: string | null;
          currency: 'USD' | 'INR';
          total_rows?: number;
          valid_rows?: number;
          error_rows?: number;
          summary?: Json;
          started_at?: string;
          finished_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          import_file_id?: string;
          mapping_template_id?: string | null;
          import_kind?: Database['public']['Enums']['import_kind'];
          status?: Database['public']['Enums']['import_job_status'];
          template_key?: string | null;
          currency?: 'USD' | 'INR';
          total_rows?: number;
          valid_rows?: number;
          error_rows?: number;
          summary?: Json;
          started_at?: string;
          finished_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      import_rows: {
        Row: {
          id: string;
          workspace_id: string;
          import_job_id: string;
          import_file_id: string;
          source_row_number: number;
          import_kind: Database['public']['Enums']['import_kind'];
          original_row: Json;
          normalized_payload: Json | null;
          validation_status: Database['public']['Enums']['validation_status'];
          errors: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          import_job_id: string;
          import_file_id: string;
          source_row_number: number;
          import_kind: Database['public']['Enums']['import_kind'];
          original_row: Json;
          normalized_payload?: Json | null;
          validation_status: Database['public']['Enums']['validation_status'];
          errors?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          import_job_id?: string;
          import_file_id?: string;
          source_row_number?: number;
          import_kind?: Database['public']['Enums']['import_kind'];
          original_row?: Json;
          normalized_payload?: Json | null;
          validation_status?: Database['public']['Enums']['validation_status'];
          errors?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      securities: {
        Row: {
          id: string;
          workspace_id: string;
          symbol: string;
          exchange: string | null;
          query_symbol: string;
          display_name: string;
          asset_class: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          symbol: string;
          exchange?: string | null;
          query_symbol: string;
          display_name: string;
          asset_class: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          symbol?: string;
          exchange?: string | null;
          query_symbol?: string;
          display_name?: string;
          asset_class?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      portfolio_holdings: {
        Row: {
          id: string;
          workspace_id: string;
          import_job_id: string;
          import_file_id: string;
          security_id: string;
          quantity: number;
          average_cost: number;
          current_price: number;
          currency: 'USD' | 'INR';
          source_row_numbers: number[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          import_job_id: string;
          import_file_id: string;
          security_id: string;
          quantity: number;
          average_cost: number;
          current_price: number;
          currency: 'USD' | 'INR';
          source_row_numbers?: number[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          import_job_id?: string;
          import_file_id?: string;
          security_id?: string;
          quantity?: number;
          average_cost?: number;
          current_price?: number;
          currency?: 'USD' | 'INR';
          source_row_numbers?: number[];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      portfolio_transactions: {
        Row: {
          id: string;
          workspace_id: string;
          import_job_id: string;
          import_file_id: string;
          import_row_id: string | null;
          security_id: string;
          side: 'BUY' | 'SELL';
          quantity: number;
          unit_price: number;
          currency: 'USD' | 'INR';
          executed_at: string;
          source_row_number: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          import_job_id: string;
          import_file_id: string;
          import_row_id?: string | null;
          security_id: string;
          side: 'BUY' | 'SELL';
          quantity: number;
          unit_price: number;
          currency: 'USD' | 'INR';
          executed_at: string;
          source_row_number?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          import_job_id?: string;
          import_file_id?: string;
          import_row_id?: string | null;
          security_id?: string;
          side?: 'BUY' | 'SELL';
          quantity?: number;
          unit_price?: number;
          currency?: 'USD' | 'INR';
          executed_at?: string;
          source_row_number?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      import_kind: 'holdings_snapshot' | 'transaction_history';
      import_source_type: 'csv' | 'xlsx';
      import_job_status: 'pending' | 'processing' | 'imported' | 'failed';
      validation_status: 'valid' | 'warning' | 'error' | 'skipped';
    };
    CompositeTypes: Record<string, never>;
  };
};
