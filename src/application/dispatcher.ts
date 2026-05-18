/**
 * A simple CQRS dispatcher pattern
 */

export interface IRequest<TResponse> {
  __brand?: 'IRequest';
  _responseType?: TResponse;
}

export interface IRequestHandler<TRequest extends IRequest<any>, TResponse> {
  handle(request: TRequest): Promise<TResponse>;
}

export class Dispatcher {
  private handlers = new Map<string, IRequestHandler<any, any>>();

  register<TRequest extends IRequest<any>, TResponse>(
    requestType: string,
    handler: IRequestHandler<TRequest, TResponse>
  ) {
    this.handlers.set(requestType, handler);
  }

  async send<TResponse>(request: IRequest<TResponse>): Promise<TResponse> {
    const handler = this.handlers.get(request.constructor.name);
    if (!handler) {
      throw new Error(`No handler registered for ${request.constructor.name}`);
    }
    return handler.handle(request);
  }
}

export const mediator = new Dispatcher();
