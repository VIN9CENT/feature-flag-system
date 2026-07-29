declare module "pg" {
  export interface QueryResult<T = any> {
    rows: T[];
  }

  export class Client {
    constructor(options: { connectionString: string });
    connect(): Promise<void>;
    end(): Promise<void>;
    query<T = any>(queryText: string, values?: unknown[]): Promise<QueryResult<T>>;
  }
}
