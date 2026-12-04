
package com.guseva.conference_system.entity;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/** Заявка на участие в конференции. Все данные работы хранятся здесь один раз. */
@Entity
@Table(name = "application")
public class Application {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 500)
    private String title;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "direction_id", nullable = false)
    private Direction direction;

    /**
     * Пользователь, который подал заявку.
     * Не обязательно совпадает с первым автором работы.
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "submitter_id", nullable = false)
    private User submitter;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ApplicationStatus status;

    @Embedded
    private Thesis thesis;

    /** Комментарий организатора к последнему решению. */
    @Column(name = "organizer_comment", columnDefinition = "TEXT")
    private String organizerComment;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @OneToMany(
            mappedBy = "application",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @OrderBy("position")
    private List<Author> authors = new ArrayList<>();

    protected Application() {
    }

    /** Новая заявка сразу имеет статус «подана». */
    public Application(
            String title,
            Direction direction,
            User submitter,
            Thesis thesis,
            Instant now
    ) {
        this.title = title;
        this.direction = direction;
        this.submitter = submitter;
        this.thesis = thesis;
        this.status = ApplicationStatus.SUBMITTED;
        this.createdAt = now;
        this.updatedAt = now;
    }

    /** Изменить заявку: статус становится «изменена». */
    public void change(String title, Direction direction, Thesis thesis, Instant now) {
        this.title = title;
        this.direction = direction;
        this.thesis = thesis;
        this.status = ApplicationStatus.CHANGED;
        this.updatedAt = now;
    }

    /** Заявку можно менять и отзывать, пока она не отозвана. */
    public boolean isActive() {
        return status != ApplicationStatus.WITHDRAWN;
    }

    /** Автор может менять заявку, пока организатор не принял по ней окончательное решение. */
    public boolean isEditableByAuthor() {
        return status == ApplicationStatus.SUBMITTED
                || status == ApplicationStatus.CHANGED
                || status == ApplicationStatus.REVISION;
    }

    /** Решение организатора: утверждена, отклонена или отправлена на доработку. */
    public void moderate(ApplicationStatus decision, String comment, Instant now) {
        this.status = decision;
        this.organizerComment = comment;
        this.updatedAt = now;
    }

    public boolean isSubmittedBy(Long userId) {
        return submitter.getId().equals(userId);
    }

    /** Пользователь подал заявку или указан среди её авторов. */
    public boolean isOwnedBy(Long userId) {
        return isSubmittedBy(userId)
                || authors.stream().anyMatch(a -> a.getUser().getId().equals(userId));
    }

    /** Совпадают ли название, направление и тезисы с переданными. */
    public boolean hasSameContent(String title, Direction direction, Thesis thesis) {
        return this.title.equals(title)
                && this.direction.getId().equals(direction.getId())
                && this.thesis.equals(thesis);
    }

    /** Совпадает ли список авторов (с учётом порядка) с переданным списком id. */
    public boolean hasSameAuthors(List<Long> userIds) {
        return authors.stream().map(a -> a.getUser().getId()).toList().equals(userIds);
    }

    public void withdraw(Instant now) {
        this.status = ApplicationStatus.WITHDRAWN;
        this.updatedAt = now;
    }

    public Author addAuthor(User user) {
        Author author = new Author(
                this,
                user,
                (short) (authors.size() + 1)
        );
        authors.add(author);
        return author;
    }

    public void removeLastAuthor() {
        if (!authors.isEmpty()) {
            authors.remove(authors.size() - 1);
        }
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public Direction getDirection() {
        return direction;
    }

    public User getSubmitter() {
        return submitter;
    }

    public ApplicationStatus getStatus() {
        return status;
    }

    public Thesis getThesis() {
        return thesis;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public List<Author> getAuthors() {
        return authors;
    }

    public String getOrganizerComment() {
        return organizerComment;
    }
}
