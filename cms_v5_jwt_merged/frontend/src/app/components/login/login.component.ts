import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { TimetableService } from '../../services/timetable.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl:'./login.component.html',
 styleUrls:['./login.component.css']
})
export class LoginComponent implements OnInit {
  email    = '';
  password = '';
  loading  = false;
  errorMsg = '';
  showPwd  = false;

  // Teacher class-picker modal
  showClassPicker = false;
  teacherClasses: string[] = [];

  constructor(
    private authService: AuthService,
    private timetableService: TimetableService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Show session-expired or device-mismatch message passed via router state
    const nav = this.router.getCurrentNavigation();
    const state = nav?.extras?.state as { alertMsg?: string } | undefined;
    if (state?.alertMsg) {
      this.errorMsg = state.alertMsg;
    }
    // Also check history state (when navigated programmatically)
    const histState = history.state as { alertMsg?: string };
    if (!this.errorMsg && histState?.alertMsg) {
      this.errorMsg = histState.alertMsg;
    }
  }

  fill(email: string, pwd: string): void { 
    this.email = email; 
    this.password = pwd;
  }



onLogin(): void {
  this.errorMsg = '';
  this.loading = true;

  this.authService.login(this.email, this.password).subscribe({
    next: (res) => {
      this.loading = false;

      const role = res.user.role;
      const className = res.user.className;

      switch (role) {
        case 'admin':
          this.router.navigate(['/admin/dashboard']);
          break;

        case 'teacher':
          // Fetch the distinct classes this teacher teaches
          this.timetableService.getTeacherClasses().subscribe({
            next: (r: any) => {
              const classes: string[] = r.classes || [];

              if (classes.length <= 1) {
                // Only one (or zero) class — go straight to timetable
                const nav: any[] = ['/teacher/timetable'];

                const extras = classes.length === 1
                  ? { queryParams: { className: classes[0] } }
                  : {};

                this.router.navigate(nav, extras);
              } else {
                // Multiple classes — show picker modal
                this.teacherClasses = classes;
                this.showClassPicker = true;
              }
            },
            error: () => this.router.navigate(['/teacher/dashboard'])
          });
          break;

        case 'cr':
          // CR → their own class timetable
          this.router.navigate(['/cr/timetable']);
          break;

        default:
          // student → their class timetable
          this.router.navigate(['/student/timetable']);
          break;
      }
    },

    error: (err) => {
      this.loading = false;
      this.errorMsg = err.error?.message ||
        'Login failed. Please check your credentials.';
    }
  });
}

selectTeacherClass(className: string): void {
  this.showClassPicker = false;

  this.router.navigate(['/teacher/timetable'], {
    queryParams: { className }
  });
}
}
