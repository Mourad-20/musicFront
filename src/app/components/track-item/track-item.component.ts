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
  styleUrls: ["./track-item.componenet.scss"],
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
      cssClass: "custom-light-action-sheet",
      buttons: [
        {
          text: "Add to Favorite",
          icon: "assets/ionicons/heart.svg",
          handler: () => {
            this.playlistService.addtofavories(track);
            track.isInFavorie = !track.isInFavorie;
            this.showToast(`Added to Favorites`);
          },
        },
        {
          text: "Add to Playlist",
          icon: "assets/ionicons/list.svg",
          handler: () => {
            this.openPlaylistPicker(track);
          },
        },
        {
          text: "Share",
          icon: "assets/ionicons/share-social.svg",

          handler: () => {
            this.presentShareMenu(track);
          },
        },
        {
          text: "Cancel",
          role: "cancel",
          icon: "assets/ionicons/close.svg",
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
      componentProps: {
        track: track,
      },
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
