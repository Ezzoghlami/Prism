import { Pipe, PipeTransform } from '@angular/core';
import { rewriteLocalAssetUrl } from '../utils/media-url';

@Pipe({ name: 'backendAssetUrl' })
export class BackendAssetUrlPipe implements PipeTransform {
  transform(value: string | null | undefined): string | null {
    return rewriteLocalAssetUrl(value);
  }
}
