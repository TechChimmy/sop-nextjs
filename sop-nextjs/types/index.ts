export type UserRole = 'admin' | 'sme' | 'reviewer' | 'publisher' | 'consumer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface AuthPayload {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
}

export type AcceleratorType = 'document' | 'template' | 'image' | 'link' | 'video';

export interface Accelerator {
  id: string;
  entity_id: string;
  name: string;
  accelerator_type: AcceleratorType;
  url: string;
  created_at: string;
}

export interface ReferenceLink {
  label: string;
  url: string;
}

export interface AdditionalLink {
  label: string;
  url: string;
}

export interface Entity {
  id: string;
  name: string;
  entity_type: 'entity' | 'task';
  parent_id: string | null;
  folder_id: string | null;
  has_overview: boolean;
  has_accelerators: boolean;
  overview_content: string | null;
  entry_criteria: string | null;
  exit_criteria: string | null;
  metadata_json: Record<string, string> | null;
  references_json: ReferenceLink[] | null;
  additional_links_json: AdditionalLink[] | null;
  order_index: number;
  created_by: string;
  created_at: string;
  updated_at: string;
  accelerators?: Accelerator[];
  children?: Entity[];
  calculatedLevel?: string;
}

export interface Folder {
  id: string;
  name: string;
  parent_folder_id: string | null;
  created_at: string;
  updated_at: string;
}

export type ContentStatus = 'draft' | 'submitted' | 'approved' | 'rejected';

export interface Content {
  id: string;
  title: string;
  description: string | null;
  entity_id: string | null;
  accelerator_id: string | null;
  created_by_id: string;
  reviewer_id: string | null;
  status: ContentStatus;
  reviewer_notes: string | null;
  file_url: string | null;
  file_name: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  created_by_name?: string;
  created_by_email?: string;
  reviewer_name?: string;
  reviewer_email?: string;
  entity_name?: string;
  accelerator_name?: string;
}

export interface FolderTreeResponse {
  folders: Folder[];
  methodologies: Entity[];
}
