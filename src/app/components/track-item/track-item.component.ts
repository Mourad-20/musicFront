import { Component, Input, computed } from "@angular/core";
import { CommonModule } from "@angular/common";
import { IonicModule } from "@ionic/angular";
import { MusicService } from "../../services/music.service";
import { PlaylistService } from "../../services/playlist.service";
import { TrackService } from "../../services/track.service";
import { PlaylistPickerModalComponent } from "../playlist-picker-modal/playlist-picker-modal.component";
//import { Track } from '../../models/track.model';
import { Track } from "../../interfaces/app.interfaces";
import { IconPlayComponent } from "../icons/icon-play.component";
import { IconPauseComponent } from "../icons/icon-pause.component";
import { IconHeartComponent } from "../icons/icon-heart.component";
import { IconMoreVerticalComponent } from "../icons/icons.components";
import {
  ActionSheetController,
  ModalController,
  ToastController,
} from "@ionic/angular";
@Component({
  selector: "app-track-item",
  standalone: true,
  imports: [CommonModule, IonicModule, IconPlayComponent],

  templateUrl: "./track.item.html",
  styles: [
    `
      .track-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        cursor: pointer;
        transition: background 0.2s ease;
        border-radius: 4px;

        &:hover,
        &:active {
          background: var(--spotify-gray-light);
        }

        &.active {
          background: var(--spotify-gray-light);
        }
      }
      .playlist-menu-btn {
        background: transparent;
        border: none;
        color: rgba(255, 255, 255, 0.5);
        cursor: pointer;
        padding: 8px;
        transition: all 0.2s ease;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-right: 10px;

        &:hover {
          color: white;
          transform: scale(1.1);
        }

        &:active {
          transform: scale(0.95);
        }

        svg {
          display: block;
        }
      }
      .left {
        display: flex;
        align-items: center;
        gap: 12px;
        flex: 1;
        min-width: 0;
      }
      .loading-overlay {
        position: absolute;
        inset: 0;
        background: rgba(0, 0, 0, 0.7);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .spinner {
        width: 48px;
        height: 48px;
        border: 4px solid rgba(255, 255, 255, 0.2);
        border-top-color: #1db954;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }
      .cover-wrapper {
        position: relative;
        width: 48px;
        height: 48px;
        border-radius: 4px;
        overflow: hidden;
        flex-shrink: 0;
      }

      .cover {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .play-overlay {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.6);
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        transition: opacity 0.2s ease;
        color: var(--spotify-text);

        .track-item:hover & {
          opacity: 1;
        }
      }

      .playing-indicator {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 2px;
        background: rgba(0, 0, 0, 0.5);
      }

      .bar {
        width: 3px;
        height: 12px;
        background: var(--spotify-green);
        border-radius: 2px;
        animation: bounce 1s ease-in-out infinite;

        &:nth-child(2) {
          animation-delay: 0.2s;
        }

        &:nth-child(3) {
          animation-delay: 0.4s;
        }
      }

      @keyframes bounce {
        0%,
        100% {
          height: 8px;
        }
        50% {
          height: 16px;
        }
      }

      .info {
        flex: 1;
        min-width: 0;
      }

      .title {
        font-size: 14px;
        font-weight: 500;
        color: var(--spotify-text);
        margin-bottom: 2px;

        &.active-text {
          color: var(--spotify-green);
        }
      }

      .artist {
        font-size: 12px;
        color: var(--spotify-text-secondary);
      }

      .right {
        display: flex;
        align-items: center;
        //gap: 12px;
        padding-left: 10px;
      }

      .heart-btn {
        background: none;
        border: none;
        color: var(--spotify-text-secondary);
        padding: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.2s ease;

        &:active {
          transform: scale(0.9);
        }

        &:has(app-icon-heart[filled="true"]) {
          color: var(--spotify-green);
        }
      }

      .duration {
        font-size: 13px;
        color: var(--spotify-text-secondary);
        min-width: 40px;
        text-align: right;
      }
    `,
  ],
})
export class TrackItemComponent {
  @Input() track!: Track;
  @Input() parentPlaylistId: number = -1;
  isPlaying = this.musicService.isPlaying;
  currentTrack = this.musicService.currentTrack;

  isCurrentTrack = computed(() => {
    const current = this.currentTrack();
    return current?.url === this.track.url;
  });

  isFavorite = computed(() => this.musicService.isFavorite(""));

  constructor(
    public musicService: MusicService,
    private playlistService: PlaylistService,
    private trackService: TrackService,
    private actionSheetController: ActionSheetController,
    private modalController: ModalController,
    private toastController: ToastController
  ) {}

  playTrack(): void {
    if (this.isCurrentTrack()) {
      this.musicService.togglePlay();
    } else {
      if (this.parentPlaylistId == -1) {
        this.musicService.setPlaylistQeue([]);
      } else {
        this.musicService.setPlaylistQeue(
          this.playlistService.playlistSelected.queue
        );
      }
      this.musicService.playTrack(this.track);
    }
  }
  async presentActionSheet(track: Track, event: Event) {
    event.stopPropagation();

    const actionSheet = await this.actionSheetController.create({
      header: track.title,

      buttons: [
        {
          text: "Add to Favorite",
          icon: "heart",
          handler: () => {
            track.isInFavorie = !track.isInFavorie;
            this.showToast(
              `${track.isInFavorie ? "Added to" : "Removed from"} Favorites`
            );
          },
        },
        {
          text: "Add to Playlist",
          icon: "list",
          handler: () => {
            this.openPlaylistPicker(track);
          },
        },
        {
          text: "Share",
          icon: "share-social",
          handler: () => {
            this.presentShareMenu(track);
          },
        },
        {
          text: "Cancel",
          icon: "close",
          role: "cancel",
          data: {
            action: "cancel",
          },
        },
      ],
    });

    await actionSheet.present();
  }
  ///////////////////////////////////////////

  async openPlaylistPicker(track: Track) {
    const modal = await this.modalController.create({
      component: PlaylistPickerModalComponent,
      cssClass: "playlist-picker-modal",
    });

    await modal.present();

    const { data } = await modal.onDidDismiss();
    if (data?.playlistId) {
      //this.playlistService.addTrackToPlaylist(data.playlistId, track);
      const toast = await this.toastController.create({
        message: "Track added to playlist",
        duration: 2000,
        position: "bottom",
        color: "dark",
      });
      await toast.present();
    }
  }

  async presentShareMenu(track: Track) {
    const actionSheet = await this.actionSheetController.create({
      header: "Share this track",
      buttons: [
        {
          text: "Share via WhatsApp",
          icon: "logo-whatsapp",
          handler: () => {
            const message = `Check this song: ${track.title} - ${track.url}`;
            const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
              message
            )}`;
            window.open(whatsappUrl, "_blank");
          },
        },
        {
          text: "Copy Link",
          icon: "copy",
          handler: () => {
            navigator.clipboard.writeText(track.url).then(() => {
              this.showToast("Link copied!");
            });
          },
        },
        {
          text: "Cancel",
          role: "cancel",
        },
      ],
    });

    await actionSheet.present();
  }

  async showToast(message: string) {
    const toast = await this.toastController.create({
      message: message,
      duration: 2000,
      position: "bottom",
      color: "dark",
      buttons: [
        {
          text: "Close",
          role: "cancel",
        },
      ],
    });

    await toast.present();
  }

  ////////////////////////////////////////////////
  toggleFavorite(event: Event): void {
    event.stopPropagation();
    this.musicService.toggleFavorite("");
  }
  getimgUrl(info: string): string {
    return this.trackService.extractImageUrl(info);
  }
  formatDuration(info: string): string {
    return this.trackService.extractdurationString(info);
  }
}
